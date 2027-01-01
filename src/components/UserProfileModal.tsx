import React, { useState, useEffect } from 'react';
import { X, MessageCircle, UserPlus, UserCheck, Shield, ShoppingBag } from 'lucide-react';
import { UserProfile, Post } from '../types';
import { db } from '../firebase';
import { doc, getDoc, collection, query, where, onSnapshot, updateDoc, arrayUnion, arrayRemove, addDoc } from 'firebase/firestore';

interface UserProfileModalProps {
  userId: string | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onOpenChat: (userId: string, username: string, photoURL: string) => void;
  onSelectPost: (post: Post) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  userId,
  isOpen,
  onClose,
  currentUser,
  onOpenChat,
  onSelectPost
}) => {
  const [profileUser, setProfileUser] = useState<UserProfile | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);

    const fetchUser = async () => {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const udata = userDoc.data() as UserProfile;
        setProfileUser(udata);
        setIsFollowing(currentUser ? udata.followers?.includes(currentUser.uid) : false);
      }
      setLoading(false);
    };

    fetchUser();

    const q = query(collection(db, 'posts'), where('userId', '==', userId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Post[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Post);
      });
      setUserPosts(list);
    });

    return () => unsubscribe();
  }, [userId, currentUser]);

  if (!isOpen || !userId) return null;

  const handleFollow = async () => {
    if (!currentUser || !profileUser) return;
    const targetRef = doc(db, 'users', userId);
    const myRef = doc(db, 'users', currentUser.uid);

    if (isFollowing) {
      setIsFollowing(false);
      setProfileUser(prev => prev ? { ...prev, followers: prev.followers.filter(id => id !== currentUser.uid) } : null);
      await updateDoc(targetRef, { followers: arrayRemove(currentUser.uid) });
      await updateDoc(myRef, { following: arrayRemove(userId) });
    } else {
      setIsFollowing(true);
      setProfileUser(prev => prev ? { ...prev, followers: [...(prev.followers || []), currentUser.uid] } : null);
      await updateDoc(targetRef, { followers: arrayUnion(currentUser.uid) });
      await updateDoc(myRef, { following: arrayUnion(userId) });

      // Notify
      await addDoc(collection(db, 'notifications'), {
        userId,
        actorId: currentUser.uid,
        actorName: currentUser.username,
        actorPhotoURL: currentUser.photoURL,
        type: 'follow',
        text: 'a commencé à vous suivre',
        read: false,
        createdAt: Date.now()
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="bg-zinc-950 border border-zinc-800 text-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 bg-zinc-900 hover:bg-zinc-800 text-white p-2 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        {loading ? (
          <div className="p-12 text-center text-zinc-500">Chargement du profil...</div>
        ) : profileUser ? (
          <>
            {/* Header info */}
            <div className="p-6 border-b border-zinc-900 flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
              <img
                src={profileUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                alt={profileUser.username}
                className="w-24 h-24 rounded-full object-cover border-2 border-white/20 shadow-xl"
              />
              <div className="flex-1 text-center sm:text-left">
                <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 mb-2">
                  <h2 className="text-xl font-bold">{profileUser.displayName || profileUser.username}</h2>
                  {profileUser.isAdmin && (
                    <span className="bg-white text-black text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center space-x-1 w-fit mx-auto sm:mx-0">
                      <Shield className="w-3 h-3" />
                      <span>ADMIN</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 font-mono mb-3">@{profileUser.username}</p>
                <p className="text-xs text-zinc-200 mb-4 max-w-md">{profileUser.bio}</p>

                <div className="flex justify-center sm:justify-start space-x-6 text-xs mb-4">
                  <div>
                    <span className="font-bold text-white block text-sm">{userPosts.length}</span>
                    <span className="text-zinc-500">Publications</span>
                  </div>
                  <div>
                    <span className="font-bold text-white block text-sm">{profileUser.followers?.length || 0}</span>
                    <span className="text-zinc-500">Abonnés</span>
                  </div>
                  <div>
                    <span className="font-bold text-white block text-sm">{profileUser.following?.length || 0}</span>
                    <span className="text-zinc-500">Abonnements</span>
                  </div>
                </div>

                {currentUser && currentUser.uid !== profileUser.uid && (
                  <div className="flex space-x-3 justify-center sm:justify-start">
                    <button
                      onClick={handleFollow}
                      className={`px-5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                        isFollowing
                          ? 'bg-zinc-900 text-white border border-zinc-700 hover:bg-zinc-800'
                          : 'bg-white text-black hover:bg-zinc-200'
                      }`}
                    >
                      {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                      <span>{isFollowing ? 'Abonné' : 'Suivre'}</span>
                    </button>

                    <button
                      onClick={() => {
                        onClose();
                        onOpenChat(profileUser.uid, profileUser.username, profileUser.photoURL);
                      }}
                      className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white px-5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Message</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* User Posts Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 flex items-center space-x-1.5">
                <ShoppingBag className="w-4 h-4" />
                <span>Articles en vente ({userPosts.length})</span>
              </h3>

              {userPosts.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-xs">
                  Cet utilisateur n'a publié aucun vêtement pour le moment.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {userPosts.map((post) => (
                    <div
                      key={post.id}
                      onClick={() => {
                        onClose();
                        onSelectPost(post);
                      }}
                      className="group bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800/80 cursor-pointer hover:border-white transition flex flex-col"
                    >
                      <div className="aspect-square bg-black overflow-hidden relative">
                        <img
                          src={post.images?.[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=400'}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md px-2 py-0.5 rounded-md text-xs font-bold font-mono">
                          {post.price} €
                        </div>
                      </div>
                      <div className="p-2.5">
                        <h4 className="text-xs font-semibold truncate text-white">{post.title}</h4>
                        <span className="text-[10px] text-zinc-400 uppercase">{post.category}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="p-12 text-center text-zinc-500">Utilisateur introuvable.</div>
        )}
      </div>
    </div>
  );
};
