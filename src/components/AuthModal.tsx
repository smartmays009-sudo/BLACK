import React, { useState } from 'react';
import { X, Mail, Lock, User, ArrowRight, Sparkles } from 'lucide-react';
import { auth, db } from '../firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        if (!username.trim()) {
          throw new Error('Veuillez entrer un nom d\'utilisateur.');
        }
        const userCred = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCred.user.uid;

        const newUser = {
          uid,
          email,
          username: username.toLowerCase().replace(/\s+/g, '_'),
          displayName: displayName || username,
          photoURL: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200`,
          bio: 'Passionné(e) de mode et de streetwear sur BLACK STORE.',
          followers: [],
          following: [],
          isAdmin: email.toLowerCase() === 'admin@blackstore.com' || email.toLowerCase().includes('admin'),
          createdAt: Date.now()
        };

        await setDoc(doc(db, 'users', uid), newUser);
      } else {
        const userCred = await signInWithEmailAndPassword(auth, email, password);
        const uid = userCred.user.uid;
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (!userDoc.exists()) {
          await setDoc(doc(db, 'users', uid), {
            uid,
            email,
            username: email.split('@')[0],
            displayName: email.split('@')[0],
            photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
            bio: 'Mode & Streetwear enthusiast.',
            followers: [],
            following: [],
            isAdmin: email.toLowerCase().includes('admin'),
            createdAt: Date.now()
          });
        }
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Une erreur est survenue lors de l\'authentification.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setEmail('demo@blackstore.com');
    setPassword('demodemo123');
    setUsername('demo_user');
    setDisplayName('Demo User');
    setLoading(true);
    setError('');

    try {
      try {
        const userCred = await signInWithEmailAndPassword(auth, 'demo@blackstore.com', 'demodemo123');
        const uid = userCred.user.uid;
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (!userDoc.exists()) {
          await setDoc(doc(db, 'users', uid), {
            uid,
            email: 'demo@blackstore.com',
            username: 'demo_user',
            displayName: 'Demo User',
            photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
            bio: 'Compte Démo BLACK STORE.',
            followers: [],
            following: [],
            isAdmin: false,
            createdAt: Date.now()
          });
        }
      } catch (signInErr) {
        // If demo account doesn't exist, create it
        const userCred = await createUserWithEmailAndPassword(auth, 'demo@blackstore.com', 'demodemo123');
        const uid = userCred.user.uid;
        await setDoc(doc(db, 'users', uid), {
          uid,
          email: 'demo@blackstore.com',
          username: 'demo_user',
          displayName: 'Demo User',
          photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
          bio: 'Compte Démo BLACK STORE.',
          followers: [],
          following: [],
          isAdmin: false,
          createdAt: Date.now()
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erreur démo');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminDemo = async () => {
    setEmail('admin@blackstore.com');
    setPassword('admindemo123');
    setLoading(true);
    setError('');

    try {
      try {
        const userCred = await signInWithEmailAndPassword(auth, 'admin@blackstore.com', 'admindemo123');
        const uid = userCred.user.uid;
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (!userDoc.exists()) {
          await setDoc(doc(db, 'users', uid), {
            uid,
            email: 'admin@blackstore.com',
            username: 'blackstore_admin',
            displayName: 'Administrateur',
            photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
            bio: 'Administrateur Officiel BLACK STORE.',
            followers: [],
            following: [],
            isAdmin: true,
            createdAt: Date.now()
          });
        }
      } catch {
        const userCred = await createUserWithEmailAndPassword(auth, 'admin@blackstore.com', 'admindemo123');
        const uid = userCred.user.uid;
        await setDoc(doc(db, 'users', uid), {
          uid,
          email: 'admin@blackstore.com',
          username: 'blackstore_admin',
          displayName: 'Administrateur',
          photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
          bio: 'Administrateur Officiel BLACK STORE.',
          followers: [],
          following: [],
          isAdmin: true,
          createdAt: Date.now()
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erreur admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-950 border border-zinc-800 text-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white p-2 rounded-full hover:bg-zinc-900 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-white text-black font-black text-2xl flex items-center justify-center rounded-xl mx-auto mb-3 tracking-tighter shadow-lg">
            BS
          </div>
          <h2 className="text-2xl font-bold tracking-tight">BLACK STORE</h2>
          <p className="text-zinc-400 text-xs mt-1">
            {isSignUp ? 'Rejoignez la communauté mode & streetwear' : 'Connectez-vous à votre compte'}
          </p>
        </div>

        {error && (
          <div className="bg-red-950/50 border border-red-800 text-red-200 text-xs p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Nom d'utilisateur</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ex: fashion_lover99"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 pl-10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Nom complet (Affichage)</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="ex: Alex Dupont"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.com"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 pl-10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">Mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-4 h-4 text-zinc-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 pl-10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-white transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black hover:bg-zinc-200 font-semibold py-3 rounded-xl text-sm transition flex items-center justify-center space-x-2 shadow-lg cursor-pointer"
          >
            <span>{loading ? 'Chargement...' : isSignUp ? 'Créer mon compte' : 'Se connecter'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-zinc-900 flex flex-col space-y-2">
          <button
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 py-2 rounded-xl text-xs font-medium transition flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
            <span>Accès rapide (Compte Démo Client)</span>
          </button>

          <button
            onClick={handleAdminDemo}
            disabled={loading}
            className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 py-2 rounded-xl text-xs font-medium transition flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-white" />
            <span>Accès Administrateur</span>
          </button>
        </div>

        <div className="mt-5 text-center">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-xs text-zinc-400 hover:text-white transition"
          >
            {isSignUp ? 'Déjà un compte ? Se connecter' : 'Pas de compte ? S\'inscrire gratuitement'}
          </button>
        </div>
      </div>
    </div>
  );
};
