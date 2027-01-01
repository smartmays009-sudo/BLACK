import React, { useState, useEffect } from 'react';
import { X, Heart, MessageCircle, Share2, Send, Flag, ShieldAlert, Trash2 } from 'lucide-react';
import { Post, Comment, UserProfile } from '../types';
import { db } from '../firebase';
import { collection, addDoc, query, where, orderBy, onSnapshot, deleteDoc, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

interface PostDetailModalProps {
  post: Post | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onOpenProfile: (userId: string) => void;
  onOpenChat: (userId: string, username: string, photoURL: string) => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  isOpen,
  onClose,
  currentUser,
  onOpenProfile,
  onOpenChat
}) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportedSuccess, setReportedSuccess] = useState(false);

  useEffect(() => {
    if (!post) return;
    setIsLiked(currentUser ? post.likes?.includes(currentUser.uid) : false);
    setLikesCount(post.likes?.length || 0);
    setIsFavorite(currentUser ? post.favorites?.includes(currentUser.uid) : false);
    setActiveImageIndex(0);

    const q = query(collection(db, 'comments'), where('postId', '==', post.id), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Comment[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Comment);
      });
      setComments(list);
    });

    return () => unsubscribe();
  }, [post, currentUser]);

  if (!isOpen || !post) return null;

  const handleLike = async () => {
    if (!currentUser) return;
    const postRef = doc(db, 'posts', post.id);
    if (isLiked) {
      setIsLiked(false);
      setLikesCount(c => c - 1);
      await updateDoc(postRef, { likes: arrayRemove(currentUser.uid) });
    } else {
      setIsLiked(true);
      setLikesCount(c => c + 1);
      await updateDoc(postRef, { likes: arrayUnion(currentUser.uid) });

      // Notify owner if not self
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

  const handleFavorite = async () => {
    if (!currentUser) return;
    const postRef = doc(db, 'posts', post.id);
    if (isFavorite) {
      setIsFavorite(false);
      await updateDoc(postRef, { favorites: arrayRemove(currentUser.uid) });
    } else {
      setIsFavorite(true);
      await updateDoc(postRef, { favorites: arrayUnion(currentUser.uid) });
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newCommentText.trim()) return;

    await addDoc(collection(db, 'comments'), {
      postId: post.id,
      userId: currentUser.uid,
      username: currentUser.username,
      userPhotoURL: currentUser.photoURL,
      text: newCommentText.trim(),
      createdAt: Date.now()
    });

    // Notify owner
    if (post.userId !== currentUser.uid) {
      await addDoc(collection(db, 'notifications'), {
        userId: post.userId,
        actorId: currentUser.uid,
        actorName: currentUser.username,
        actorPhotoURL: currentUser.photoURL,
        type: 'comment',
        postId: post.id,
        text: `a commenté votre publication "${post.title}"`,
        read: false,
        createdAt: Date.now()
      });
    }

    setNewCommentText('');
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    const postRef = doc(db, 'posts', post.id);
    await updateDoc(postRef, {
      reported: true,
      reportReason: reportReason.trim()
    });
    setReportedSuccess(true);
    setTimeout(() => {
      setShowReportModal(false);
      setReportedSuccess(false);
      setReportReason('');
    }, 2000);
  };

  const handleDeletePost = async () => {
    if (!confirm('Voulez-vous vraiment supprimer cette publication ?')) return;
    await deleteDoc(doc(db, 'posts', post.id));
    onClose();
  };

  const sharePost = () => {
    if (navigator.share) {
      navigator.share({
        title: post.title,
        text: `Regardez ce vêtement sur BLACK STORE: ${post.title} à ${post.price}€`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Lien copié dans le presse-papier !');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="bg-zinc-950 border border-zinc-800 text-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 bg-black/60 hover:bg-black text-white p-2 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Images */}
        <div className="md:w-1/2 bg-black flex flex-col justify-center relative min-h-[300px] md:min-h-[500px]">
          <div className="relative flex-1 flex items-center justify-center overflow-hidden">
            <img
              src={post.images?.[activeImageIndex] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'}
              alt={post.title}
              className="max-h-[400px] w-full object-contain"
            />
          </div>

          {post.images && post.images.length > 1 && (
            <div className="flex justify-center space-x-2 p-3 bg-zinc-950/85">
              {post.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition ${
                    activeImageIndex === idx ? 'border-white scale-105' : 'border-transparent opacity-60'
                  }`}
                >
                  <img src={img} alt="thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details & Comments */}
        <div className="md:w-1/2 flex flex-col h-full max-h-[90vh] bg-zinc-950 border-t md:border-t-0 md:border-l border-zinc-800">
          {/* Seller Header */}
          <div className="p-4 border-b border-zinc-900 flex items-center justify-between">
            <div
              className="flex items-center space-x-3 cursor-pointer group"
              onClick={() => onOpenProfile(post.userId)}
            >
              <img
                src={post.userPhotoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                alt={post.username}
                className="w-10 h-10 rounded-full object-cover border border-zinc-800"
              />
              <div>
                <h4 className="font-semibold text-sm group-hover:underline">{post.username}</h4>
                <span className="text-[10px] text-zinc-400">
                  {new Date(post.createdAt).toLocaleDateString()} • <span className="uppercase text-white font-mono">{post.category}</span>
                </span>
              </div>
            </div>

            {currentUser && currentUser.uid === post.userId ? (
              <button
                onClick={handleDeletePost}
                className="p-2 text-red-400 hover:text-red-300 hover:bg-red-950/30 rounded-full transition"
                title="Supprimer la publication"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : currentUser ? (
              <button
                onClick={() => onOpenChat(post.userId, post.username, post.userPhotoURL)}
                className="bg-white text-black hover:bg-zinc-200 text-xs font-semibold px-3 py-1.5 rounded-full transition"
              >
                Contacter
              </button>
            ) : null}
          </div>

          {/* Post Info */}
          <div className="p-4 border-b border-zinc-900">
            <div className="flex justify-between items-start mb-2">
              <h2 className="text-lg font-bold text-white">{post.title}</h2>
              <span className="text-xl font-black text-white font-mono">{post.price} €</span>
            </div>
            <p className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">{post.description}</p>
          </div>

          {/* Action Bar */}
          <div className="px-4 py-3 border-b border-zinc-900 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleLike}
                className={`flex items-center space-x-1.5 transition ${isLiked ? 'text-red-500 font-bold' : 'text-zinc-400 hover:text-white'}`}
              >
                <Heart className={`w-5 h-5 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
                <span className="text-xs">{likesCount}</span>
              </button>

              <button className="flex items-center space-x-1.5 text-zinc-400 hover:text-white transition">
                <MessageCircle className="w-5 h-5" />
                <span className="text-xs">{comments.length}</span>
              </button>

              <button
                onClick={handleFavorite}
                className={`text-xs font-medium px-2.5 py-1 rounded-lg border transition ${
                  isFavorite ? 'bg-white text-black border-white font-bold' : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800'
                }`}
              >
                {isFavorite ? '★ Favoris' : '☆ Favoris'}
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={sharePost}
                className="p-2 text-zinc-400 hover:text-white rounded-full hover:bg-zinc-900 transition"
                title="Partager"
              >
                <Share2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowReportModal(true)}
                className="p-2 text-zinc-500 hover:text-red-400 rounded-full hover:bg-zinc-900 transition"
                title="Signaler"
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Comments List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[150px]">
            {comments.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-xs">
                Aucun commentaire pour le moment. Soyez le premier à commenter !
              </div>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="flex items-start space-x-3 text-xs">
                  <img
                    src={comment.userPhotoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt={comment.username}
                    className="w-7 h-7 rounded-full object-cover mt-0.5 cursor-pointer"
                    onClick={() => onOpenProfile(comment.userId)}
                  />
                  <div className="flex-1 bg-zinc-900/80 p-2.5 rounded-xl border border-zinc-800/80">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold text-white cursor-pointer hover:underline" onClick={() => onOpenProfile(comment.userId)}>
                        {comment.username}
                      </span>
                      <span className="text-[10px] text-zinc-500">{new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-zinc-200">{comment.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add Comment Input */}
          {currentUser ? (
            <form onSubmit={handleAddComment} className="p-3 border-t border-zinc-900 bg-zinc-950 flex items-center space-x-2">
              <input
                type="text"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Ajouter un commentaire..."
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white transition"
              />
              <button
                type="submit"
                disabled={!newCommentText.trim()}
                className="bg-white text-black hover:bg-zinc-200 p-2 rounded-xl transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="p-3 border-t border-zinc-900 bg-zinc-950 text-center text-xs text-zinc-400">
              Connectez-vous pour aimer et commenter.
            </div>
          )}
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl w-full max-w-sm text-white relative">
            <h3 className="text-base font-bold mb-2 flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <span>Signaler cette publication</span>
            </h3>
            {reportedSuccess ? (
              <div className="bg-green-950 text-green-200 p-3 rounded-xl text-xs text-center">
                Signalement envoyé avec succès. Merci !
              </div>
            ) : (
              <form onSubmit={handleReport} className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Raison du signalement</label>
                  <textarea
                    required
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Contenu inapproprié, arnaque, contrefaçon..."
                    rows={3}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-white"
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 py-2 rounded-xl text-xs font-semibold transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-red-600 hover:bg-red-500 py-2 rounded-xl text-xs font-semibold transition"
                  >
                    Envoyer
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
