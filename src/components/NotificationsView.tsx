import React, { useState, useEffect } from 'react';
import { Bell, Heart, MessageCircle, UserPlus, CheckCheck } from 'lucide-react';
import { NotificationItem, UserProfile, Post } from '../types';
import { db } from '../firebase';
import { collection, query, where, orderBy, onSnapshot, updateDoc, doc } from 'firebase/firestore';

interface NotificationsViewProps {
  currentUser: UserProfile;
  onSelectPost: (post: Post) => void;
  onOpenProfile: (userId: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ currentUser, onSelectPost, onOpenProfile }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: NotificationItem[] = [];
      snapshot.forEach(d => {
        list.push({ id: d.id, ...d.data() } as NotificationItem);
      });
      setNotifications(list);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser.uid]);

  const markAllAsRead = async () => {
    for (const notif of notifications) {
      if (!notif.read) {
        await updateDoc(doc(db, 'notifications', notif.id), { read: true });
      }
    }
  };

  return (
    <div className="max-w-xl mx-auto pb-24 pt-2 px-3 sm:px-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-900">
          <h2 className="text-base font-bold flex items-center space-x-2">
            <Bell className="w-5 h-5" />
            <span>Notifications</span>
          </h2>
          {notifications.some(n => !n.read) && (
            <button
              onClick={markAllAsRead}
              className="text-xs text-zinc-400 hover:text-white transition flex items-center space-x-1 bg-zinc-900 px-3 py-1 rounded-xl"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Tout marquer comme lu</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="text-center py-16 text-zinc-500 text-xs">Chargement des notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16 text-zinc-500 text-xs">
            Aucune notification pour le moment.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={async () => {
                  if (!notif.read) {
                    await updateDoc(doc(db, 'notifications', notif.id), { read: true });
                  }
                  if (notif.actorId) {
                    onOpenProfile(notif.actorId);
                  }
                }}
                className={`p-3.5 rounded-xl border flex items-center space-x-3 cursor-pointer transition ${
                  notif.read ? 'bg-zinc-950 border-zinc-900' : 'bg-zinc-900/60 border-zinc-800'
                }`}
              >
                <img
                  src={notif.actorPhotoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                  alt={notif.actorName}
                  className="w-10 h-10 rounded-full object-cover border border-zinc-800"
                />
                <div className="flex-1 text-xs">
                  <span className="font-bold text-white">{notif.actorName}</span>{' '}
                  <span className="text-zinc-300">{notif.text}</span>
                  <span className="block text-[10px] text-zinc-500 mt-0.5">
                    {new Date(notif.createdAt).toLocaleDateString()} à {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                {!notif.read && (
                  <span className="w-2 h-2 bg-white rounded-full" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
