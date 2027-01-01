import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { UserProfile, Post } from './types';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { FeedView } from './components/FeedView';
import { ExploreView } from './components/ExploreView';
import { PublishView } from './components/PublishView';
import { MessagesView } from './components/MessagesView';
import { ProfileView } from './components/ProfileView';
import { NotificationsView } from './components/NotificationsView';
import { AdminDashboard } from './components/AdminDashboard';
import { PostDetailModal } from './components/PostDetailModal';
import { UserProfileModal } from './components/UserProfileModal';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [currentTab, setCurrentTab] = useState<'feed' | 'explore' | 'publish' | 'messages' | 'profile' | 'notifications' | 'admin'>('feed');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Modals & Chat targets
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [selectedProfileUserId, setSelectedProfileUserId] = useState<string | null>(null);
  const [chatTarget, setChatTarget] = useState<{ userId: string; username: string; photoURL: string } | null>(null);

  // Unread counts
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setCurrentUser(userDoc.data() as UserProfile);
          } else {
            const newUser: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              username: firebaseUser.email?.split('@')[0] || 'user',
              displayName: firebaseUser.displayName || 'Utilisateur',
              photoURL: firebaseUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
              bio: 'Streetwear & fashion lover.',
              followers: [],
              following: [],
              isAdmin: firebaseUser.email?.toLowerCase().includes('admin') || false,
              createdAt: Date.now()
            };
            setCurrentUser(newUser);
          }
        } catch (err) {
          console.error(err);
        }
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // Listen for unread notifications and messages
  useEffect(() => {
    if (!currentUser) {
      setUnreadMessagesCount(0);
      setUnreadNotifsCount(0);
      return;
    }

    // Unread notifications
    const notifsQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', currentUser.uid),
      where('read', '==', false)
    );
    const unsubNotifs = onSnapshot(notifsQuery, (snap) => {
      setUnreadNotifsCount(snap.size);
    });

    // Unread messages across conversations
    const convoQuery = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', currentUser.uid)
    );
    const unsubConvos = onSnapshot(convoQuery, (snap) => {
      // We can count conversations or messages where receiverId is currentUser and read is false
      // For simplicity let's listen to unread messages
    });

    return () => {
      unsubNotifs();
      unsubConvos();
    };
  }, [currentUser]);

  const handleLogout = async () => {
    await auth.signOut();
    setCurrentUser(null);
    setCurrentTab('feed');
  };

  const refreshUser = async () => {
    if (!auth.currentUser) return;
    const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
    if (userDoc.exists()) {
      setCurrentUser(userDoc.data() as UserProfile);
    }
  };

  const openChatWithUser = (userId: string, username: string, photoURL: string) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    setChatTarget({ userId, username, photoURL });
    setCurrentTab('messages');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center font-mono">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-12 h-12 bg-white text-black font-black text-2xl flex items-center justify-center rounded-xl animate-pulse">
            BS
          </div>
          <span className="text-xs text-zinc-400 tracking-widest uppercase">BLACK STORE INITIALISATION...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans antialiased selection:bg-white selection:text-black">
      {/* Navbar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        currentUser={currentUser}
        unreadMessagesCount={unreadMessagesCount}
        unreadNotifsCount={unreadNotifsCount}
        onLogout={handleLogout}
        onOpenAuth={() => setShowAuthModal(true)}
      />

      {/* Main Content View */}
      <main className="pt-16 pb-12">
        {currentTab === 'feed' && (
          <FeedView
            currentUser={currentUser}
            onSelectPost={(post) => setSelectedPost(post)}
            onOpenProfile={(uid) => setSelectedProfileUserId(uid)}
            onOpenAuth={() => setShowAuthModal(true)}
          />
        )}

        {currentTab === 'explore' && (
          <ExploreView
            onSelectPost={(post) => setSelectedPost(post)}
            onOpenProfile={(uid) => setSelectedProfileUserId(uid)}
          />
        )}

        {currentTab === 'publish' && currentUser && (
          <PublishView
            currentUser={currentUser}
            onSuccess={() => setCurrentTab('feed')}
          />
        )}

        {currentTab === 'messages' && currentUser && (
          <MessagesView
            currentUser={currentUser}
            initialChatUserId={chatTarget?.userId}
            initialChatUsername={chatTarget?.username}
            initialChatPhotoURL={chatTarget?.photoURL}
            onOpenProfile={(uid) => setSelectedProfileUserId(uid)}
          />
        )}

        {currentTab === 'profile' && currentUser && (
          <ProfileView
            currentUser={currentUser}
            onSelectPost={(post) => setSelectedPost(post)}
            onRefreshUser={refreshUser}
          />
        )}

        {currentTab === 'notifications' && currentUser && (
          <NotificationsView
            currentUser={currentUser}
            onSelectPost={(post) => setSelectedPost(post)}
            onOpenProfile={(uid) => setSelectedProfileUserId(uid)}
          />
        )}

        {currentTab === 'admin' && currentUser && (
          <AdminDashboard
            currentUser={currentUser}
            onSelectPost={(post) => setSelectedPost(post)}
          />
        )}
      </main>

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => {
          setShowAuthModal(false);
          refreshUser();
        }}
      />

      {/* Post Detail Modal */}
      <PostDetailModal
        post={selectedPost}
        isOpen={!!selectedPost}
        onClose={() => setSelectedPost(null)}
        currentUser={currentUser}
        onOpenProfile={(uid) => {
          setSelectedPost(null);
          setSelectedProfileUserId(uid);
        }}
        onOpenChat={(uid, uname, uphoto) => {
          setSelectedPost(null);
          openChatWithUser(uid, uname, uphoto);
        }}
      />

      {/* User Profile Modal */}
      <UserProfileModal
        userId={selectedProfileUserId}
        isOpen={!!selectedProfileUserId}
        onClose={() => setSelectedProfileUserId(null)}
        currentUser={currentUser}
        onOpenChat={(uid, uname, uphoto) => {
          setSelectedProfileUserId(null);
          openChatWithUser(uid, uname, uphoto);
        }}
        onSelectPost={(post) => {
          setSelectedProfileUserId(null);
          setSelectedPost(post);
        }}
      />
    </div>
  );
}
