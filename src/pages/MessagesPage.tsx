import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, Phone, Package } from 'lucide-react';
import {
  collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useApp } from '../context/AppContext';
import { Conversation, Message } from '../types';
import { EmptyState, LiquidButton } from '../components/UI';
import { buildWhatsappUrl, formatTime, safeId, t } from '../utils/helpers';

export const MessagesPage: React.FC = () => {
  const {
    lang, user, profile, openAuthModal, stores, pendingChatTarget, clearPendingChatTarget, notify,
  } = useApp();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  // Listen to user's conversations (customer OR seller)
  useEffect(() => {
    if (!user?.uid) return;
    const map = new Map<string, Conversation>();
    const sync = () => {
      const list = Array.from(map.values()).sort((a, b) => {
        const ta = (a.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const tb = (b.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return tb - ta;
      });
      setConversations(list);
    };

    const qCust = query(collection(db, 'conversations'), where('customerId', '==', user.uid), limit(30));
    const qSell = query(collection(db, 'conversations'), where('sellerId', '==', user.uid), limit(30));

    const u1 = onSnapshot(qCust, (snap) => {
      snap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }));
      sync();
    }, () => {});
    const u2 = onSnapshot(qSell, (snap) => {
      snap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }));
      sync();
    }, () => {});

    return () => {
      u1();
      u2();
    };
  }, [user?.uid]);

  // Create or open conversation if redirected from Store/Product page
  useEffect(() => {
    if (!user?.uid || !pendingChatTarget) return;
    const convId = `c_${user.uid}_${pendingChatTarget.storeId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
    const existing = conversations.find((c) => c.id === convId);
    if (existing) {
      setActiveId(existing.id);
      clearPendingChatTarget();
      return;
    }
    const convDoc = {
      id: convId,
      customerId: user.uid,
      customerName: (profile?.displayName || user.displayName || 'Customer').slice(0, 120),
      sellerId: pendingChatTarget.sellerId,
      storeId: pendingChatTarget.storeId,
      storeName: pendingChatTarget.storeName.slice(0, 160),
      productId: pendingChatTarget.productId || '',
      productTitle: pendingChatTarget.productTitle || '',
      lastMessage: '',
      unreadCustomer: 0,
      unreadSeller: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    setDoc(doc(db, 'conversations', convId), convDoc, { merge: true })
      .then(() => {
        setActiveId(convId);
        clearPendingChatTarget();
      })
      .catch(() => {
        clearPendingChatTarget();
      });
  }, [user?.uid, pendingChatTarget, conversations, profile?.displayName, clearPendingChatTarget]);

  // Real-time messages for active conversation
  useEffect(() => {
    if (!activeId || !user?.uid) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'conversations', activeId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Message, 'id'>) })));
    }, () => {});
    return unsub;
  }, [activeId, user?.uid]);

  if (!user) {
    return (
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 page-enter">
        <EmptyState
          icon={<MessageSquare className="w-7 h-7" />}
          title={t(lang, 'المحادثات الخاصة', 'Private Messaging')}
          description={t(lang, 'سجّل الدخول بحساب Google للتواصل مباشرة وبأمان مع البائعين.', 'Sign in with Google to message sellers securely in real time.')}
          action={<LiquidButton variant="primary" size="lg" onClick={() => openAuthModal('login')}>{t(lang, 'تسجيل الدخول', 'Sign In')}</LiquidButton>}
        />
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeId);
  const activeStore = activeConv ? stores.find((s) => s.id === activeConv.storeId) : undefined;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    setSending(true);
    try {
      const msgId = safeId('msg');
      const text = draft.trim().slice(0, 2000);
      await setDoc(doc(db, 'conversations', activeConv.id, 'messages', msgId), {
        id: msgId,
        senderId: user.uid,
        senderName: (profile?.displayName || user.displayName || 'User').slice(0, 120),
        text,
        productRefId: activeConv.productId || '',
        productRefName: activeConv.productTitle || '',
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'conversations', activeConv.id), {
        lastMessage: text.slice(0, 500),
        updatedAt: serverTimestamp(),
        unreadSeller: user.uid === activeConv.customerId ? (activeConv.unreadSeller ?? 0) + 1 : 0,
        unreadCustomer: user.uid === activeConv.sellerId ? (activeConv.unreadCustomer ?? 0) + 1 : 0,
      });

      const recipientId = user.uid === activeConv.customerId ? activeConv.sellerId : activeConv.customerId;
      if (recipientId && !recipientId.startsWith('demo-owner-')) {
        const nid = safeId('ntf');
        await setDoc(doc(db, 'notifications', nid), {
          id: nid,
          userId: recipientId,
          titleAr: `رسالة جديدة من ${profile?.displayName || user.displayName || 'مستخدم'}`,
          titleEn: `New message from ${profile?.displayName || user.displayName || 'User'}`,
          bodyAr: text.slice(0, 120),
          bodyEn: text.slice(0, 120),
          type: 'message',
          link: '/messages',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
      setDraft('');
    } catch {
      notify(t(lang, 'تعذر إرسال الرسالة', 'Could not send message'), 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 page-enter">
      <h1 className="text-2xl font-bold text-[#1A1E1C] mb-6">{t(lang, 'الرسائل', 'Messages')}</h1>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 min-h-[520px]">
        {/* Thread List */}
        <div className="md:col-span-4 glass-panel rounded-3xl p-3 space-y-1.5 overflow-y-auto max-h-[600px]">
          {conversations.length === 0 ? (
            <p className="text-xs text-[#5B645F] text-center py-12 px-4 leading-relaxed">
              {t(lang, 'لا توجد محادثات بعد. افتح صفحة أي متجر واضغط "مراسلة البائع".', 'No conversations yet. Visit any store and click "Contact Seller".')}
            </p>
          ) : (
            conversations.map((conv) => {
              const title = user.uid === conv.customerId ? conv.storeName : conv.customerName;
              const active = conv.id === activeId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveId(conv.id)}
                  className={`w-full text-start p-3.5 rounded-2xl transition-colors cursor-pointer ${
                    active ? 'bg-[#0F4C3A] text-white' : 'hover:bg-[#0F4C3A]/6 text-[#1A1E1C]'
                  }`}
                >
                  <div className="font-semibold text-sm truncate">{title || t(lang, 'محادثة', 'Conversation')}</div>
                  <div className={`text-xs truncate mt-0.5 ${active ? 'text-white/80' : 'text-[#5B645F]'}`}>
                    {conv.lastMessage || conv.productTitle || t(lang, 'بدء محادثة جديدة', 'Start chatting')}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Chat Area */}
        <div className="md:col-span-8 glass-panel-strong rounded-3xl flex flex-col overflow-hidden min-h-[460px]">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#5B645F]">
              <MessageSquare className="w-8 h-8 mb-3 opacity-50" />
              <p className="text-sm">{t(lang, 'اختر محادثة لعرض الرسائل', 'Select a conversation to view messages')}</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-[#0F4C3A]/10 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-[#1A1E1C]">
                    {user.uid === activeConv.customerId ? activeConv.storeName : activeConv.customerName}
                  </h2>
                  {activeConv.productTitle && (
                    <p className="text-xs text-[#5B645F] inline-flex items-center gap-1 mt-0.5">
                      <Package className="w-3.5 h-3.5" />
                      {activeConv.productTitle}
                    </p>
                  )}
                </div>
                {activeStore?.whatsapp && (
                  <a
                    href={buildWhatsappUrl(activeStore.whatsapp, t(lang, 'مرحباً، أتواصل بخصوص استفسار على منصة محلّك.', 'Hello, reaching out from MAHLAK.'))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C3A] px-3 py-1.5 rounded-xl bg-[#EAF2EF]"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t(lang, 'واتساب', 'WhatsApp')}</span>
                  </a>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[400px]">
                {messages.length === 0 && (
                  <p className="text-xs text-center text-[#5B645F] py-8">
                    {t(lang, 'اكتب رسالتك الأولى للبائع أدناه.', 'Write your first message below.')}
                  </p>
                )}
                {messages.map((m) => {
                  const mine = m.senderId === user.uid;
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          mine ? 'bg-[#0F4C3A] text-white' : 'bg-[#F0ECE1] text-[#1A1E1C]'
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="text-[10px] text-[#5B645F] mt-1 px-1">{formatTime(m.createdAt, lang)}</span>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-[#0F4C3A]/10 flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder={t(lang, 'اكتب رسالتك...', 'Type your message...')}
                  className="flex-1 glass-input rounded-2xl px-4 py-2.5 text-sm"
                />
                <LiquidButton type="submit" variant="primary" size="md" disabled={sending || !draft.trim()}>
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{t(lang, 'إرسال', 'Send')}</span>
                </LiquidButton>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
