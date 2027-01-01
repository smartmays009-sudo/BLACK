import React, { useState, useEffect } from 'react';
import { User, Settings, ShoppingBag, Heart, Shield, Edit3, Check, X } from 'lucide-react';
import { UserProfile, Post } from '../types';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';

interface ProfileViewProps {
  currentUser: UserProfile;
  onSelectPost: (post: Post) => void;
  onRefreshUser: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ currentUser, onSelectPost, onRefreshUser }) => {
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [favoritePosts, setFavoritePosts] = useState<Post[]>([]);
  const [activeTab, setActiveTab] = useState<'posts' | 'favorites'>('posts');
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(currentUser.displayName || '');
  const [bio, setBio] = useState(currentUser.bio || '');
  const [photoURL, setPhotoURL] = useState(currentUser.photoURL || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch my posts
    const q1 = query(collection(db, 'posts'), where('userId', '==', currentUser.uid));
    const unsub1 = onSnapshot(q1, (snapshot) => {
      const list: Post[] = [];
      snapshot.forEach(d => list.push({ id: d.id, ...d.data() } as Post));
      setUserPosts(list);
    });

    // Fetch all posts to filter favorites
    const q2 = query(collection(db, 'posts'));
    const unsub2 = onSnapshot(q2, (snapshot) => {
      const list: Post[] = [];
      snapshot.forEach(d => {
        const p = { id: d.id, ...d.data() } as Post;
        if (p.favorites?.includes(currentUser.uid)) {
          list.push(p);
        }
      });
      setFavoritePosts(list);
    });

    return () => {
      unsub1();
      unsub2();
    };
  }, [currentUser.uid]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        displayName: displayName.trim(),
        bio: bio.trim(),
        photoURL: photoURL.trim()
      });
      setIsEditing(false);
      onRefreshUser();
      alert('Profil mis à jour avec succès !');
    } catch (err: any) {
      alert('Erreur : ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-24 pt-2 px-3 sm:px-4">
      {/* Profile Card */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-white shadow-2xl mb-6 relative">
        {currentUser.isAdmin && (
          <div className="absolute top-4 right-4 bg-white text-black text-[10px] font-bold px-3 py-1 rounded-full flex items-center space-x-1">
            <Shield className="w-3.5 h-3.5" />
            <span>ADMINISTRATEUR</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
          <img
            src={currentUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
            alt={currentUser.username}
            className="w-24 h-24 rounded-full object-cover border-2 border-white/20 shadow-xl"
          />

          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold mb-0.5">{currentUser.displayName || currentUser.username}</h2>
            <p className="text-xs text-zinc-400 font-mono mb-3">@{currentUser.username}</p>
            <p className="text-xs text-zinc-200 mb-4 max-w-md">{currentUser.bio}</p>

            <div className="flex justify-center sm:justify-start space-x-6 text-xs mb-4">
              <div>
                <span className="font-bold text-white block text-sm">{userPosts.length}</span>
                <span className="text-zinc-500">Publications</span>
              </div>
              <div>
                <span className="font-bold text-white block text-sm">{currentUser.followers?.length || 0}</span>
                <span className="text-zinc-500">Abonnés</span>
              </div>
              <div>
                <span className="font-bold text-white block text-sm">{currentUser.following?.length || 0}</span>
                <span className="text-zinc-500">Abonnements</span>
              </div>
            </div>

            <button
              onClick={() => setIsEditing(!isEditing)}
              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white px-5 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center space-x-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditing ? 'Fermer l\'édition' : 'Modifier le profil'}</span>
            </button>
          </div>
        </div>

        {/* Edit Form Drawer */}
        {isEditing && (
          <form onSubmit={handleSaveProfile} className="mt-6 pt-6 border-t border-zinc-900 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Modifier vos informations</h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nom d'affichage</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">URL de la photo de profil</label>
              <input
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Biographie</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-white"
              />
            </div>
            <div className="flex space-x-2">
              <button
                type="submit"
                disabled={loading}
                className="bg-white text-black hover:bg-zinc-200 px-6 py-2 rounded-xl text-xs font-bold transition"
              >
                {loading ? 'Enregistrement...' : 'Enregistrer'}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs transition"
              >
                Annuler
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-800 mb-4">
        <button
          onClick={() => setActiveTab('posts')}
          className={`flex-1 pb-3 text-xs font-bold tracking-wider uppercase transition flex items-center justify-center space-x-2 border-b-2 ${
            activeTab === 'posts' ? 'border-white text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Mes Vêtements ({userPosts.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('favorites')}
          className={`flex-1 pb-3 text-xs font-bold tracking-wider uppercase transition flex items-center justify-center space-x-2 border-b-2 ${
            activeTab === 'favorites' ? 'border-white text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>Favoris ({favoritePosts.length})</span>
        </button>
      </div>

      {/* Grid */}
      {activeTab === 'posts' ? (
        userPosts.length === 0 ? (
          <div className="text-center py-16 bg-zinc-950 border border-zinc-900 rounded-2xl p-6 text-zinc-500 text-xs">
            Vous n'avez publié aucun vêtement pour l'instant. Utilisez le bouton [+] pour publier.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {userPosts.map((post) => (
              <div
                key={post.id}
                onClick={() => onSelectPost(post)}
                className="group bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden cursor-pointer hover:border-white transition flex flex-col"
              >
                <div className="aspect-square bg-black relative overflow-hidden">
                  <img src={post.images?.[0]} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition" />
                  <div className="absolute bottom-2 right-2 bg-black/85 px-2 py-0.5 rounded-lg text-xs font-bold font-mono text-white">
                    {post.price} €
                  </div>
                </div>
                <div className="p-2.5">
                  <h4 className="text-xs font-semibold text-white truncate">{post.title}</h4>
                  <span className="text-[10px] text-zinc-400 uppercase">{post.category}</span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        favoritePosts.length === 0 ? (
          <div className="text-center py-16 bg-zinc-950 border border-zinc-900 rounded-2xl p-6 text-zinc-500 text-xs">
            Aucun vêtement en favori pour l'instant. Cliquez sur ☆ sur les publications pour les ajouter.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {favoritePosts.map((post) => (
              <div
                key={post.id}
                onClick={() => onSelectPost(post)}
                className="group bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden cursor-pointer hover:border-white transition flex flex-col"
              >
                <div className="aspect-square bg-black relative overflow-hidden">
                  <img src={post.images?.[0]} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition" />
                  <div className="absolute bottom-2 right-2 bg-black/85 px-2 py-0.5 rounded-lg text-xs font-bold font-mono text-white">
                    {post.price} €
                  </div>
                </div>
                <div className="p-2.5">
                  <h4 className="text-xs font-semibold text-white truncate">{post.title}</h4>
                  <span className="text-[10px] text-zinc-400 uppercase">@{post.username}</span>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};
