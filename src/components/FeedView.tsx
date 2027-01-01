import React, { useState, useEffect } from 'react';
import { Search, Heart, MessageCircle, Share2, Filter, Sparkles, Tag, ShoppingBag } from 'lucide-react';
import { Post, Category, UserProfile } from '../types';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, updateDoc, doc, arrayUnion, arrayRemove, addDoc } from 'firebase/firestore';

interface FeedViewProps {
  currentUser: UserProfile | null;
  onSelectPost: (post: Post) => void;
  onOpenProfile: (userId: string) => void;
  onOpenAuth: () => void;
}

const CATEGORIES: { label: string; value: Category | 'all' }[] = [
  { label: 'Tous', value: 'all' },
  { label: 'Chaussures', value: 'chaussures' },
  { label: 'Pantalons', value: 'pantalons' },
  { label: 'T-shirts', value: 't-shirts' },
  { label: 'Robes', value: 'robes' },
  { label: 'Vestes', value: 'vestes' },
  { label: 'Accessoires', value: 'accessoires' },
  { label: 'Autres', value: 'autres' },
];

export const FeedView: React.FC<FeedViewProps> = ({ currentUser, onSelectPost, onOpenProfile, onOpenAuth }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Post[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Post);
      });
      setPosts(list);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLike = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation();
    if (!currentUser) {
      onOpenAuth();
      return;
    }

    const isLiked = post.likes?.includes(currentUser.uid);
    const postRef = doc(db, 'posts', post.id);

    if (isLiked) {
      await updateDoc(postRef, { likes: arrayRemove(currentUser.uid) });
    } else {
      await updateDoc(postRef, { likes: arrayUnion(currentUser.uid) });

      if (post.userId !== currentUser.uid) {
        await addDoc(collection(db, 'notifications'), {
          userId: post.userId,
          actorId: currentUser.uid,
          actorName: currentUser.username,
          actorPhotoURL: currentUser.photoURL,
          type: 'like',
          postId: post.id,
          text: `a aimé votre vêtement "${post.title}"`,
          read: false,
          createdAt: Date.now()
        });
      }
    }
  };

  const handleFavorite = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation();
    if (!currentUser) {
      onOpenAuth();
      return;
    }

    const isFav = post.favorites?.includes(currentUser.uid);
    const postRef = doc(db, 'posts', post.id);

    if (isFav) {
      await updateDoc(postRef, { favorites: arrayRemove(currentUser.uid) });
    } else {
      await updateDoc(postRef, { favorites: arrayUnion(currentUser.uid) });
    }
  };

  const filteredPosts = posts.filter(post => {
    // Hide reported posts unless admin
    if (post.reported && !currentUser?.isAdmin) return false;

    const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
    const matchesSearch = 
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.username.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-2xl mx-auto pb-24 pt-2 px-3 sm:px-4">
      {/* Hero Banner / Welcome */}
      <div className="bg-gradient-to-r from-zinc-900 to-black border border-zinc-800 rounded-2xl p-5 mb-5 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10">
          <span className="bg-white text-black text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider font-mono inline-block mb-2">
            Collection 2026
          </span>
          <h2 className="text-2xl font-black tracking-tight mb-1">BLACK STORE</h2>
          <p className="text-xs text-zinc-400 max-w-sm">
            Le réseau social et marketplace de référence pour le streetwear, le luxe et la mode indépendante.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-4">
        <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher un vêtement, une marque, un style..."
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white transition shadow-sm"
        />
      </div>

      {/* Category Filter Chips */}
      <div className="flex overflow-x-auto space-x-2 pb-3 mb-4 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setSelectedCategory(cat.value)}
            className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-medium transition flex items-center space-x-1.5 ${
              selectedCategory === cat.value
                ? 'bg-white text-black font-bold shadow-md'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            <Tag className="w-3.5 h-3.5 opacity-70" />
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Feed List */}
      {loading ? (
        <div className="text-center py-20 text-zinc-500 text-xs">Chargement du fil d'actualité...</div>
      ) : filteredPosts.length === 0 ? (
        <div className="text-center py-20 bg-zinc-950 border border-zinc-900 rounded-2xl p-8">
          <ShoppingBag className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white mb-1">Aucune publication trouvée</h3>
          <p className="text-xs text-zinc-500">Essayez de modifier vos filtres ou soyez le premier à publier !</p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredPosts.map((post) => {
            const isLiked = currentUser ? post.likes?.includes(currentUser.uid) : false;
            const isFav = currentUser ? post.favorites?.includes(currentUser.uid) : false;

            return (
              <div
                key={post.id}
                onClick={() => onSelectPost(post)}
                className="bg-zinc-950 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-lg hover:border-zinc-700 transition cursor-pointer flex flex-col"
              >
                {/* Post Header */}
                <div className="p-3.5 flex items-center justify-between border-b border-zinc-900">
                  <div
                    className="flex items-center space-x-3 group"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProfile(post.userId);
                    }}
                  >
                    <img
                      src={post.userPhotoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                      alt={post.username}
                      className="w-8 h-8 rounded-full object-cover border border-zinc-800"
                    />
                    <div>
                      <h4 className="text-xs font-semibold text-white group-hover:underline">{post.username}</h4>
                      <span className="text-[10px] text-zinc-500">{new Date(post.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <span className="bg-zinc-900 text-zinc-300 border border-zinc-800 text-[10px] font-mono px-2.5 py-1 rounded-full uppercase">
                    {post.category}
                  </span>
                </div>

                {/* Post Image */}
                <div className="aspect-square bg-black overflow-hidden relative">
                  <img
                    src={post.images?.[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'}
                    alt={post.title}
                    className="w-full h-full object-cover hover:scale-105 transition duration-500"
                  />
                  <div className="absolute bottom-3 right-3 bg-black/85 backdrop-blur-md px-3 py-1 rounded-xl text-sm font-black font-mono text-white shadow-lg border border-zinc-800">
                    {post.price} €
                  </div>
                </div>

                {/* Post Footer / Content */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-white">{post.title}</h3>
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={(e) => handleLike(e, post)}
                        className={`flex items-center space-x-1 transition ${isLiked ? 'text-red-500' : 'text-zinc-400 hover:text-white'}`}
                      >
                        <Heart className={`w-5 h-5 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
                        <span className="text-xs">{post.likes?.length || 0}</span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPost(post);
                        }}
                        className="flex items-center space-x-1 text-zinc-400 hover:text-white transition"
                      >
                        <MessageCircle className="w-5 h-5" />
                        <span className="text-xs">Commenter</span>
                      </button>

                      <button
                        onClick={(e) => handleFavorite(e, post)}
                        className={`text-xs px-2 py-1 rounded-lg border transition ${
                          isFav ? 'bg-white text-black font-bold border-white' : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                        }`}
                      >
                        {isFav ? '★' : '☆'}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed">{post.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
