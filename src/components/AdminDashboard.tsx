import React, { useState, useEffect } from 'react';
import { Shield, Trash2, Users, ShoppingBag, AlertTriangle, CheckCircle } from 'lucide-react';
import { UserProfile, Post } from '../types';
import { db } from '../firebase';
import { collection, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';

interface AdminDashboardProps {
  currentUser: UserProfile;
  onSelectPost: (post: Post) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser, onSelectPost }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'reported' | 'posts' | 'users'>('reported');

  const fetchData = async () => {
    setLoading(true);
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const usersList: UserProfile[] = [];
      usersSnap.forEach(d => usersList.push(d.data() as UserProfile));
      setUsers(usersList);

      const postsSnap = await getDocs(collection(db, 'posts'));
      const postsList: Post[] = [];
      postsSnap.forEach(d => postsList.push({ id: d.id, ...d.data() } as Post));
      setPosts(postsList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (!currentUser.isAdmin) {
    return (
      <div className="max-w-md mx-auto py-24 text-center text-white">
        <Shield className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold mb-2">Accès Restreint</h2>
        <p className="text-xs text-zinc-400">Vous devez disposer des privilèges administrateur pour accéder à cette page.</p>
      </div>
    );
  }

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Supprimer définitivement cette publication ?')) return;
    await deleteDoc(doc(db, 'posts', postId));
    setPosts(prev => prev.filter(p => p.id !== postId));
  };

  const handleDismissReport = async (postId: string) => {
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, { reported: false, reportReason: null });
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, reported: false, reportReason: undefined } : p));
  };

  const reportedPosts = posts.filter(p => p.reported);

  return (
    <div className="max-w-4xl mx-auto pb-24 pt-2 px-3 sm:px-4 text-white">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-2xl mb-6">
        <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-zinc-900">
          <div className="w-10 h-10 bg-white text-black rounded-xl flex items-center justify-center font-bold">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Tableau de Bord Administrateur</h2>
            <p className="text-xs text-zinc-400">Gestion des signalements, modération des publications et des utilisateurs</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-zinc-900/80 p-4 rounded-xl border border-zinc-800">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider block mb-1">Signalements</span>
            <span className="text-2xl font-black">{reportedPosts.length}</span>
          </div>
          <div className="bg-zinc-900/80 p-4 rounded-xl border border-zinc-800">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider block mb-1">Publications</span>
            <span className="text-2xl font-black">{posts.length}</span>
          </div>
          <div className="bg-zinc-900/80 p-4 rounded-xl border border-zinc-800">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider block mb-1">Utilisateurs</span>
            <span className="text-2xl font-black">{users.length}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-800 mb-6">
          <button
            onClick={() => setActiveTab('reported')}
            className={`flex-1 pb-3 text-xs font-bold uppercase transition border-b-2 flex items-center justify-center space-x-1.5 ${
              activeTab === 'reported' ? 'border-white text-white' : 'border-transparent text-zinc-500'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span>Signalés ({reportedPosts.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex-1 pb-3 text-xs font-bold uppercase transition border-b-2 flex items-center justify-center space-x-1.5 ${
              activeTab === 'posts' ? 'border-white text-white' : 'border-transparent text-zinc-500'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Tous les Vêtements ({posts.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`flex-1 pb-3 text-xs font-bold uppercase transition border-b-2 flex items-center justify-center space-x-1.5 ${
              activeTab === 'users' ? 'border-white text-white' : 'border-transparent text-zinc-500'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Utilisateurs ({users.length})</span>
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-zinc-500 text-xs">Chargement...</div>
        ) : activeTab === 'reported' ? (
          reportedPosts.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-xs">Aucun signalement en attente. Tout est propre !</div>
          ) : (
            <div className="space-y-3">
              {reportedPosts.map(post => (
                <div key={post.id} className="bg-zinc-900 border border-red-900/50 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onSelectPost(post)}>
                    <img src={post.images?.[0]} alt={post.title} className="w-14 h-14 object-cover rounded-lg" />
                    <div>
                      <h4 className="text-xs font-bold">{post.title}</h4>
                      <p className="text-[10px] text-zinc-400">Vendeur : @{post.username} • {post.price} €</p>
                      <p className="text-[10px] text-red-400 mt-1 font-semibold">Raison : {post.reportReason}</p>
                    </div>
                  </div>
                  <div className="flex space-x-2 w-full sm:w-auto">
                    <button
                      onClick={() => handleDismissReport(post.id)}
                      className="flex-1 sm:flex-none bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                    >
                      Ignorer
                    </button>
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="flex-1 sm:flex-none bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'posts' ? (
          <div className="space-y-3">
            {posts.map(post => (
              <div key={post.id} className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onSelectPost(post)}>
                  <img src={post.images?.[0]} alt={post.title} className="w-12 h-12 object-cover rounded-lg" />
                  <div>
                    <h4 className="text-xs font-bold">{post.title}</h4>
                    <p className="text-[10px] text-zinc-400">@{post.username} • {post.price} € • {post.category}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeletePost(post.id)}
                  className="bg-red-950/60 hover:bg-red-900 text-red-300 p-2 rounded-xl transition"
                  title="Supprimer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {users.map(u => (
              <div key={u.uid} className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img src={u.photoURL} alt={u.username} className="w-10 h-10 rounded-full object-cover" />
                  <div>
                    <h4 className="text-xs font-bold">{u.displayName || u.username} {u.isAdmin && <span className="text-[10px] bg-white text-black px-1.5 py-0.5 rounded ml-1 font-mono">ADMIN</span>}</h4>
                    <p className="text-[10px] text-zinc-400">@{u.username} • {u.email}</p>
                  </div>
                </div>
                <span className="text-[10px] text-zinc-500 font-mono">Inscrit le {new Date(u.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
