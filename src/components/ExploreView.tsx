import React, { useState, useEffect } from 'react';
import { Compass, TrendingUp, Sparkles, Users, ShoppingBag, ArrowRight } from 'lucide-react';
import { Post, UserProfile, Category } from '../types';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, getDocs } from 'firebase/firestore';

interface ExploreViewProps {
  onSelectPost: (post: Post) => void;
  onOpenProfile: (userId: string) => void;
}

const CATEGORIES_GRID: { name: string; category: Category; image: string }[] = [
  { name: 'Chaussures', category: 'chaussures', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400' },
  { name: 'Pantalons', category: 'pantalons', image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=400' },
  { name: 'T-shirts', category: 't-shirts', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=400' },
  { name: 'Robes', category: 'robes', image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400' },
  { name: 'Vestes', category: 'vestes', image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400' },
  { name: 'Accessoires', category: 'accessoires', image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400' },
];

export const ExploreView: React.FC<ExploreViewProps> = ({ onSelectPost, onOpenProfile }) => {
  const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
  const [topSellers, setTopSellers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExploreData = async () => {
      try {
        const postsSnap = await getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc')));
        const postsList: Post[] = [];
        postsSnap.forEach(d => postsList.push({ id: d.id, ...d.data() } as Post));
        // Sort by likes count
        postsList.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
        setTrendingPosts(postsList.slice(0, 6));

        const usersSnap = await getDocs(collection(db, 'users'));
        const usersList: UserProfile[] = [];
        usersSnap.forEach(d => usersList.push(d.data() as UserProfile));
        usersList.sort((a, b) => (b.followers?.length || 0) - (a.followers?.length || 0));
        setTopSellers(usersList.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchExploreData();
  }, []);

  return (
    <div className="max-w-2xl mx-auto pb-24 pt-2 px-3 sm:px-4">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center space-x-2 text-white mb-1">
          <Compass className="w-6 h-6" />
          <h2 className="text-xl font-bold tracking-tight">Explorer BLACK STORE</h2>
        </div>
        <p className="text-xs text-zinc-400">Découvrez les tendances, les créateurs populaires et les catégories phares.</p>
      </div>

      {/* Categories Grid */}
      <div className="mb-8">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 flex items-center space-x-1.5">
          <Sparkles className="w-4 h-4 text-white" />
          <span>Catégories Populaires</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {CATEGORIES_GRID.map((cat, idx) => (
            <div
              key={idx}
              onClick={() => {
                // filter feed or similar
              }}
              className="group relative h-28 rounded-2xl overflow-hidden cursor-pointer shadow-md border border-zinc-800"
            >
              <img src={cat.image} alt={cat.name} className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex items-end p-3">
                <span className="text-xs font-bold text-white tracking-wide">{cat.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Trending Posts */}
      <div className="mb-8">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 flex items-center space-x-1.5">
          <TrendingUp className="w-4 h-4 text-white" />
          <span>Tendances du moment</span>
        </h3>
        {loading ? (
          <div className="text-center py-10 text-zinc-500 text-xs">Chargement des tendances...</div>
        ) : trendingPosts.length === 0 ? (
          <div className="text-center py-8 text-zinc-500 text-xs bg-zinc-950 border border-zinc-900 rounded-2xl">
            Aucune tendance pour le moment.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {trendingPosts.map((post) => (
              <div
                key={post.id}
                onClick={() => onSelectPost(post)}
                className="group bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden cursor-pointer hover:border-white transition flex flex-col"
              >
                <div className="aspect-square bg-black relative overflow-hidden">
                  <img src={post.images?.[0]} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition" />
                  <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-0.5 rounded-lg text-xs font-bold font-mono">
                    {post.price} €
                  </div>
                </div>
                <div className="p-2.5">
                  <h4 className="text-xs font-semibold text-white truncate">{post.title}</h4>
                  <span className="text-[10px] text-zinc-400">@{post.username}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top Sellers */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 flex items-center space-x-1.5">
          <Users className="w-4 h-4 text-white" />
          <span>Créateurs à suivre</span>
        </h3>
        <div className="space-y-2.5">
          {topSellers.map((seller) => (
            <div
              key={seller.uid}
              onClick={() => onOpenProfile(seller.uid)}
              className="bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700 p-3 rounded-2xl flex items-center justify-between cursor-pointer transition shadow-sm"
            >
              <div className="flex items-center space-x-3">
                <img src={seller.photoURL} alt={seller.username} className="w-10 h-10 rounded-full object-cover border border-zinc-800" />
                <div>
                  <h4 className="text-xs font-bold text-white">{seller.displayName || seller.username}</h4>
                  <p className="text-[10px] text-zinc-400">@{seller.username} • {seller.followers?.length || 0} abonnés</p>
                </div>
              </div>
              <button className="bg-white text-black hover:bg-zinc-200 text-xs font-semibold px-4 py-1.5 rounded-xl transition">
                Voir
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
