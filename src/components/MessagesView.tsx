import React, { useState, useEffect } from 'react';
import { MessageCircle, Send, Image as ImageIcon, Check, CheckCheck, ArrowLeft, User, Shield } from 'lucide-react';
import { UserProfile, Conversation, Message } from '../types';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot, addDoc, updateDoc, doc, getDoc, setDoc } from 'firebase/firestore';

interface MessagesViewProps {
  currentUser: UserProfile;
  initialChatUserId?: string | null;
  initialChatUsername?: string | null;
  initialChatPhotoURL?: string | null;
  onOpenProfile: (userId: string) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  currentUser,
  initialChatUserId,
  initialChatUsername,
  initialChatPhotoURL,
  onOpenProfile
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeRecipient, setActiveRecipient] = useState<{ uid: string; username: string; photoURL: string } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [inputImageUrl, setInputImageUrl] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);

  // Load conversations
  useEffect(() => {
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', currentUser.uid),
      orderBy('lastMessageTimestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Conversation[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Conversation);
      });
      setConversations(list);
    });

    return () => unsubscribe();
  }, [currentUser.uid]);

  // Handle initial chat user if passed (e.g. from seller profile)
  useEffect(() => {
    if (initialChatUserId && initialChatUserId !== currentUser.uid) {
      openOrCreateConversation(initialChatUserId, initialChatUsername || 'Utilisateur', initialChatPhotoURL || '');
    }
  }, [initialChatUserId]);

  // Load messages for active conversation
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, `conversations/${activeConversationId}/messages`),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Message[] = [];
      snapshot.forEach((docSnap) => {
        const msg = { id: docSnap.id, ...docSnap.data() } as Message;
        list.push(msg);

        // Mark as read if received by current user
        if (msg.receiverId === currentUser.uid && !msg.read) {
          updateDoc(doc(db, `conversations/${activeConversationId}/messages`, msg.id), { read: true });
        }
      });
      setMessages(list);
    });

    return () => unsubscribe();
  }, [activeConversationId, currentUser.uid]);

  const openOrCreateConversation = async (targetUid: string, targetUsername: string, targetPhotoURL: string) => {
    // Check if conversation already exists
    const existing = conversations.find(c => c.participants.includes(targetUid));
    if (existing) {
      setActiveConversationId(existing.id);
      setActiveRecipient({ uid: targetUid, username: targetUsername, photoURL: targetPhotoURL });
    } else {
      // Create new conversation id
      const convoRef = doc(collection(db, 'conversations'));
      const newConvoData: Conversation = {
        id: convoRef.id,
        participants: [currentUser.uid, targetUid],
        participantData: {
          [currentUser.uid]: {
            username: currentUser.username,
            photoURL: currentUser.photoURL
          },
          [targetUid]: {
            username: targetUsername,
            photoURL: targetPhotoURL
          }
        },
        lastMessage: 'Début de la conversation',
        lastMessageTimestamp: Date.now(),
        unreadCount: {
          [currentUser.uid]: 0,
          [targetUid]: 0
        }
      };
      await setDoc(convoRef, newConvoData);
      setActiveConversationId(convoRef.id);
      setActiveRecipient({ uid: targetUid, username: targetUsername, photoURL: targetPhotoURL });
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !inputImageUrl.trim()) || !activeConversationId || !activeRecipient) return;

    const text = inputText.trim();
    const imageUrl = inputImageUrl.trim() || undefined;

    setInputText('');
    setInputImageUrl('');
    setShowImageInput(false);

    const messageData = {
      conversationId: activeConversationId,
      senderId: currentUser.uid,
      receiverId: activeRecipient.uid,
      text: text || '[Photo]',
      imageUrl,
      createdAt: Date.now(),
      read: false
    };

    await addDoc(collection(db, `conversations/${activeConversationId}/messages`), messageData);

    // Update conversation last message
    await updateDoc(doc(db, 'conversations', activeConversationId), {
      lastMessage: text || '📷 Photo',
      lastMessageTimestamp: Date.now()
    });

    // Notify recipient
    await addDoc(collection(db, 'notifications'), {
      userId: activeRecipient.uid,
      actorId: currentUser.uid,
      actorName: currentUser.username,
      actorPhotoURL: currentUser.photoURL,
      type: 'message',
      text: `vous a envoyé un message : "${text || 'Photo'}"`,
      read: false,
      createdAt: Date.now()
    });
  };

  return (
    <div className="max-w-4xl mx-auto pb-24 pt-2 px-3 sm:px-4 h-[calc(100vh-100px)] flex flex-col">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl flex-1 flex overflow-hidden shadow-2xl">
        {/* Left sidebar: Conversations list */}
        <div className={`w-full md:w-80 border-r border-zinc-900 flex flex-col ${activeConversationId ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-zinc-900 flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <MessageCircle className="w-5 h-5" />
              <span>Messages Privés</span>
            </h2>
            <span className="text-xs text-zinc-500 font-mono">{conversations.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-900/50">
            {conversations.length === 0 ? (
              <div className="text-center py-16 px-4 text-zinc-500 text-xs">
                Aucune conversation. Visitez le profil d'un vendeur pour démarrer une discussion.
              </div>
            ) : (
              conversations.map((convo) => {
                const otherUid = convo.participants.find(id => id !== currentUser.uid) || '';
                const otherData = convo.participantData?.[otherUid] || { username: 'Utilisateur', photoURL: '' };
                const isActive = activeConversationId === convo.id;

                return (
                  <div
                    key={convo.id}
                    onClick={() => {
                      setActiveConversationId(convo.id);
                      setActiveRecipient({ uid: otherUid, username: otherData.username, photoURL: otherData.photoURL });
                    }}
                    className={`p-3.5 flex items-center space-x-3 cursor-pointer transition ${
                      isActive ? 'bg-zinc-900/80' : 'hover:bg-zinc-900/40'
                    }`}
                  >
                    <img
                      src={otherData.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                      alt={otherData.username}
                      className="w-11 h-11 rounded-full object-cover border border-zinc-800"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <h4 className="text-xs font-bold text-white truncate">{otherData.username}</h4>
                        <span className="text-[10px] text-zinc-500">
                          {new Date(convo.lastMessageTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 truncate">{convo.lastMessage}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right chat room */}
        <div className={`flex-1 flex flex-col bg-zinc-950 ${!activeConversationId ? 'hidden md:flex' : 'flex'}`}>
          {activeConversationId && activeRecipient ? (
            <>
              {/* Chat Header */}
              <div className="p-3.5 border-b border-zinc-900 flex items-center justify-between bg-zinc-950/80 backdrop-blur-md">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setActiveConversationId(null)}
                    className="md:hidden p-1 text-zinc-400 hover:text-white"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <img
                    src={activeRecipient.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt={activeRecipient.username}
                    className="w-9 h-9 rounded-full object-cover border border-zinc-800 cursor-pointer"
                    onClick={() => onOpenProfile(activeRecipient.uid)}
                  />
                  <div>
                    <h4
                      className="text-xs font-bold text-white cursor-pointer hover:underline"
                      onClick={() => onOpenProfile(activeRecipient.uid)}
                    >
                      {activeRecipient.username}
                    </h4>
                    <span className="text-[10px] text-green-400 flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                      <span>En ligne sur BLACK STORE</span>
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onOpenProfile(activeRecipient.uid)}
                  className="bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 text-xs font-semibold px-3 py-1.5 rounded-xl transition"
                >
                  Voir le profil
                </button>
              </div>

              {/* Messages Scroll Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-zinc-950 to-black">
                {messages.length === 0 ? (
                  <div className="text-center py-20 text-zinc-600 text-xs">
                    Démarrez la conversation avec {activeRecipient.username} !
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === currentUser.uid;
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl p-3 text-xs shadow-md ${
                            isMe ? 'bg-white text-black rounded-br-none' : 'bg-zinc-900 text-white border border-zinc-800 rounded-bl-none'
                          }`}
                        >
                          {msg.imageUrl && (
                            <img src={msg.imageUrl} alt="attached" className="rounded-xl max-h-48 w-full object-cover mb-2" />
                          )}
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          <div className={`flex items-center justify-end space-x-1 mt-1 text-[9px] ${isMe ? 'text-zinc-500' : 'text-zinc-400'}`}>
                            <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isMe && (
                              <span>{msg.read ? <CheckCheck className="w-3 h-3 text-blue-600 inline" /> : <Check className="w-3 h-3 inline" />}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Image Input Drawer if toggled */}
              {showImageInput && (
                <div className="p-3 bg-zinc-900 border-t border-zinc-800 flex items-center space-x-2">
                  <input
                    type="url"
                    value={inputImageUrl}
                    onChange={(e) => setInputImageUrl(e.target.value)}
                    placeholder="Coller l'URL d'une photo à envoyer..."
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowImageInput(false)}
                    className="bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-2 rounded-xl text-xs"
                  >
                    Fermer
                  </button>
                </div>
              )}

              {/* Message Input Form */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-zinc-900 bg-zinc-950 flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowImageInput(!showImageInput)}
                  className="p-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-xl transition"
                  title="Envoyer une photo"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Écrivez votre message..."
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white transition"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim() && !inputImageUrl.trim()}
                  className="bg-white text-black hover:bg-zinc-200 p-2.5 rounded-xl transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-zinc-500">
              <MessageCircle className="w-12 h-12 text-zinc-700 mb-3" />
              <h3 className="text-sm font-bold text-white mb-1">Vos messages privés</h3>
              <p className="text-xs max-w-xs">Sélectionnez une conversation à gauche ou contactez un vendeur depuis ses publications.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
