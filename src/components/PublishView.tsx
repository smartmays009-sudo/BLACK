import React, { useState } from 'react';
import { PlusSquare, Upload, Sparkles, X, Image as ImageIcon } from 'lucide-react';
import { Category, UserProfile } from '../types';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';

interface PublishViewProps {
  currentUser: UserProfile | null;
  onSuccess: () => void;
}

const PRESET_IMAGES = [
  'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
  'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800',
  'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800',
  'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800',
  'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800',
];

export const PublishView: React.FC<PublishViewProps> = ({ currentUser, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<Category>('t-shirts');
  const [images, setImages] = useState<string[]>([PRESET_IMAGES[0]]);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddImageUrl = () => {
    if (!customImageUrl.trim()) return;
    setImages(prev => [...prev, customImageUrl.trim()]);
    setCustomImageUrl('');
  };

  const handleRemoveImage = (index: number) => {
    if (images.length === 1) {
      alert('Veuillez conserver au moins une photo.');
      return;
    }
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!title.trim() || !price || images.length === 0) {
      alert('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'posts'), {
        userId: currentUser.uid,
        username: currentUser.username,
        userPhotoURL: currentUser.photoURL,
        title: title.trim(),
        description: description.trim(),
        price: parseFloat(price),
        category,
        images,
        likes: [],
        favorites: [],
        createdAt: Date.now()
      });

      alert('Vêtement publié avec succès sur BLACK STORE !');
      onSuccess();
    } catch (err: any) {
      console.error(err);
      alert('Erreur lors de la publication : ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto pb-24 pt-2 px-3 sm:px-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-2xl text-white">
        <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-zinc-900">
          <div className="w-10 h-10 bg-white text-black rounded-xl flex items-center justify-center font-bold">
            <PlusSquare className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Publier un vêtement</h2>
            <p className="text-xs text-zinc-400">Mettez en vente ou partagez votre style avec la communauté</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Images Section */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-2">Photos du vêtement (au moins une)</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-3">
              {images.map((img, idx) => (
                <div key={idx} className="aspect-square bg-zinc-900 rounded-xl overflow-hidden relative border border-zinc-800 group">
                  <img src={img} alt={`upload ${idx}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 bg-black/80 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex space-x-2">
              <input
                type="url"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="Coller l'URL d'une image (ex: Unsplash)"
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white px-4 py-2 rounded-xl text-xs font-semibold transition"
              >
                Ajouter
              </button>
            </div>

            <div className="mt-2">
              <span className="text-[10px] text-zinc-500 block mb-1">Ou choisissez un modèle rapide :</span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_IMAGES.map((imgUrl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setImages(prev => [...prev, imgUrl])}
                    className="w-8 h-8 rounded-lg overflow-hidden border border-zinc-800 hover:border-white transition"
                  >
                    <img src={imgUrl} alt="preset" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Titre de l'article *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex: Veste Oversize Noir Cuir"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Catégorie *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-white transition capitalize"
            >
              <option value="chaussures">Chaussures</option>
              <option value="pantalons">Pantalons</option>
              <option value="t-shirts">T-shirts</option>
              <option value="robes">Robes</option>
              <option value="vestes">Vestes</option>
              <option value="accessoires">Accessoires</option>
              <option value="autres">Autres</option>
            </select>
          </div>

          {/* Price */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Prix (€) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="ex: 45"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="État, taille, marque, matière, conseils de style..."
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black hover:bg-zinc-200 font-bold py-3 rounded-xl text-xs tracking-wide transition shadow-lg cursor-pointer"
          >
            {loading ? 'Publication en cours...' : 'Publier sur BLACK STORE'}
          </button>
        </form>
      </div>
    </div>
  );
};
