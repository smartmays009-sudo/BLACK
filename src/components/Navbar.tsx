import React from 'react';
import { Home, Compass, PlusSquare, MessageCircle, User, Bell, Shield, LogOut } from 'lucide-react';
import { UserProfile } from '../types';

interface NavbarProps {
  currentTab: 'feed' | 'explore' | 'publish' | 'messages' | 'profile' | 'notifications' | 'admin';
  setCurrentTab: (tab: 'feed' | 'explore' | 'publish' | 'messages' | 'profile' | 'notifications' | 'admin') => void;
  currentUser: UserProfile | null;
  unreadMessagesCount: number;
  unreadNotifsCount: number;
  onLogout: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  currentUser,
  unreadMessagesCount,
  unreadNotifsCount,
  onLogout,
  onOpenAuth
}) => {
  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-black/95 backdrop-blur-md text-white border-b border-zinc-800 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-2 cursor-pointer" onClick={() => setCurrentTab('feed')}>
          <div className="w-8 h-8 bg-white text-black font-black flex items-center justify-center rounded-lg text-lg tracking-tighter">
            BS
          </div>
          <h1 className="text-xl font-bold tracking-wider font-mono">BLACK STORE</h1>
        </div>

        <div className="flex items-center space-x-3">
          {currentUser ? (
            <>
              {currentUser.isAdmin && (
                <button
                  onClick={() => setCurrentTab('admin')}
                  className={`p-2 rounded-full transition flex items-center space-x-1 text-xs font-semibold px-3 ${
                    currentTab === 'admin' ? 'bg-white text-black' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                  title="Admin Dashboard"
                >
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Admin</span>
                </button>
              )}

              <button
                onClick={() => setCurrentTab('notifications')}
                className="relative p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifsCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-white text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setCurrentTab('profile')}
                className="flex items-center space-x-2 pl-1 pr-3 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition"
              >
                <img
                  src={currentUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                  alt={currentUser.username}
                  className="w-7 h-7 rounded-full object-cover"
                />
                <span className="text-xs font-medium text-zinc-200 hidden md:inline truncate max-w-[100px]">
                  {currentUser.username}
                </span>
              </button>

              <button
                onClick={onLogout}
                className="p-2 text-zinc-400 hover:text-white transition"
                title="Déconnexion"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="bg-white text-black hover:bg-zinc-200 px-4 py-1.5 rounded-full text-sm font-semibold tracking-wide transition shadow"
            >
              Connexion
            </button>
          )}
        </div>
      </header>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-md border-t border-zinc-800 py-2 px-6 flex justify-around items-center max-w-lg mx-auto sm:rounded-t-2xl">
        <button
          onClick={() => setCurrentTab('feed')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl transition ${
            currentTab === 'feed' ? 'text-white font-bold scale-105' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Home className="w-6 h-6 mb-1" />
          <span className="text-[10px] tracking-tight">Accueil</span>
        </button>

        <button
          onClick={() => setCurrentTab('explore')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl transition ${
            currentTab === 'explore' ? 'text-white font-bold scale-105' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Compass className="w-6 h-6 mb-1" />
          <span className="text-[10px] tracking-tight">Explorer</span>
        </button>

        <button
          onClick={() => {
            if (!currentUser) {
              onOpenAuth();
            } else {
              setCurrentTab('publish');
            }
          }}
          className="flex flex-col items-center justify-center -mt-6 bg-white text-black w-13 h-13 rounded-full shadow-lg hover:bg-zinc-200 transition transform hover:scale-105 border-4 border-black"
          title="Publier un vêtement"
        >
          <PlusSquare className="w-7 h-7" />
        </button>

        <button
          onClick={() => {
            if (!currentUser) {
              onOpenAuth();
            } else {
              setCurrentTab('messages');
            }
          }}
          className={`relative flex flex-col items-center py-1 px-3 rounded-xl transition ${
            currentTab === 'messages' ? 'text-white font-bold scale-105' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <MessageCircle className="w-6 h-6 mb-1" />
          <span className="text-[10px] tracking-tight">Messages</span>
          {unreadMessagesCount > 0 && (
            <span className="absolute top-0 right-3 bg-white text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            if (!currentUser) {
              onOpenAuth();
            } else {
              setCurrentTab('profile');
            }
          }}
          className={`flex flex-col items-center py-1 px-3 rounded-xl transition ${
            currentTab === 'profile' ? 'text-white font-bold scale-105' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <User className="w-6 h-6 mb-1" />
          <span className="text-[10px] tracking-tight">Profil</span>
        </button>
      </nav>
    </>
  );
};
