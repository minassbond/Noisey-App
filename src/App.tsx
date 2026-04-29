/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Users, 
  Music, 
  LogOut, 
  Send,
  Volume2,
  X
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  serverTimestamp, 
  onSnapshot
} from 'firebase/firestore';
import { auth, db, signInWithGoogle, logout } from './lib/firebase';
import { useAuth, AuthProvider } from './hooks/useAuth';
import { useSoundListener } from './hooks/useSoundListener';
import { SOUNDS, Sound } from './constants';
import { cn } from './lib/utils';

// --- Shared Components ---

const Button = ({ 
  children, 
  className, 
  variant = 'primary', 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) => {
  const variants = {
    primary: 'bg-[#FF4E2B] text-white hover:bg-[#E03D1A] border-2 border-[#111827] active:translate-y-1 transition-all shadow-[4px_4px_0px_0px_#111827] hover:shadow-none rounded-xl',
    secondary: 'bg-white text-[#111827] border-2 border-[#111827] hover:bg-zinc-100 active:translate-y-1 transition-all shadow-[4px_4px_0px_0px_#111827] hover:shadow-none rounded-xl',
    ghost: 'text-zinc-600 hover:text-[#111827] hover:bg-zinc-100 rounded-xl',
    danger: 'bg-red-500 text-white border-2 border-[#111827] hover:bg-red-600 active:translate-y-1 transition-all shadow-[4px_4px_0px_0px_#111827] hover:shadow-none rounded-xl'
  };

  return (
    <button className={cn('px-4 py-2 font-bold uppercase tracking-tight disabled:opacity-50 disabled:cursor-not-allowed', variants[variant], className)} {...props}>
      {children}
    </button>
  );
};

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('bg-white border-2 border-[#111827] p-6 shadow-[8px_8px_0px_0px_#111827] rounded-3xl', className)}>
    {children}
  </div>
);

// --- Sub-sections ---

function FriendItem({ 
  friend, 
  isSelected, 
  onToggle 
}: { 
  friend: any, 
  isSelected: boolean, 
  onToggle: (f: any) => void, 
  key?: React.Key 
}) {
  return (
    <div 
      onClick={() => onToggle(friend)}
      className={cn(
        "flex items-center justify-between p-3 border-2 border-[#111827] bg-white hover:bg-zinc-50 transition-all rounded-2xl group cursor-pointer",
        isSelected ? "bg-yellow-50 border-[#FF4E2B] -translate-y-1 shadow-[4px_4px_0px_0px_#111827]" : ""
      )}
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          {friend.photoURL ? (
            <img src={friend.photoURL} alt={friend.displayName} className="w-9 h-9 border-2 border-[#111827] rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-9 h-9 bg-zinc-200 border-2 border-[#111827] rounded-full flex items-center justify-center font-bold text-xs text-[#111827]">
              {friend.displayName?.[0]}
            </div>
          )}
          {isSelected && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-[#FF4E2B] border-2 border-[#111827] rounded-full flex items-center justify-center">
              <div className="w-1 h-1 bg-white rounded-full" />
            </div>
          )}
        </div>
        <div className="flex flex-col">
          <span className="font-bold uppercase tracking-tight text-sm leading-none text-[#111827]">{friend.displayName}</span>
          <span className="text-[10px] font-bold text-zinc-400">TARGET</span>
        </div>
      </div>
      <input 
        type="checkbox" 
        checked={isSelected} 
        onChange={() => onToggle(friend)}
        className="w-4 h-4 accent-[#FF4E2B] border-2 border-[#111827]"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

function MainApp() {
  const { user } = useAuth();
  const [friends, setFriends] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFriends, setSelectedFriends] = useState<any[]>([]);
  const [incomingSound, setIncomingSound] = useState<{ name: string, emoji: string, from: string } | null>(null);

  const [selectedSound, setSelectedSound] = useState<Sound | null>(null);
  const [isBlasting, setIsBlasting] = useState(false);

  // Sound Listener Hook
  useSoundListener((soundId, fromName) => {
    const soundData = SOUNDS.find(s => s.id === soundId);
    if (soundData) {
      const audio = new Audio(soundData.url);
      audio.play().catch(e => console.error("Audio playback error:", e));
      
      setIncomingSound({
        name: soundData.name,
        emoji: soundData.emoji,
        from: fromName
      });

      // Clear notification after 4 seconds
      setTimeout(() => setIncomingSound(null), 4000);
    }
  });

  // Fetch users for list
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users'));
    return onSnapshot(q, (snapshot) => {
      const users = snapshot.docs
        .map(doc => doc.data())
        .filter(u => u.uid !== user.uid);
      setFriends(users);
    });
  }, [user]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    setLoading(true);
    try {
      const q = query(
        collection(db, 'users'),
        where('email', '==', searchQuery.toLowerCase())
      );
      const snap = await getDocs(q);
      const results = snap.docs.map(doc => doc.data()).filter(u => u.uid !== user?.uid);
      setSearchResults(results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleFriend = (friend: any) => {
    setSelectedFriends(prev => {
      const isAlreadySelected = prev.some(f => f.uid === friend.uid);
      if (isAlreadySelected) {
        return prev.filter(f => f.uid !== friend.uid);
      } else {
        return [...prev, friend];
      }
    });
  };

  const blastSound = async () => {
    if (selectedFriends.length === 0 || !user || !selectedSound) return;
    
    setIsBlasting(true);
    try {
      // Send to all selected friends
      const promises = selectedFriends.map(friend => 
        addDoc(collection(db, 'soundEvents'), {
          fromUid: user.uid,
          fromName: user.displayName || 'Someone',
          toUid: friend.uid,
          soundId: selectedSound.id,
          timestamp: serverTimestamp()
        })
      );
      
      await Promise.all(promises);
      
      // Temporary "Blasted!" state
      setTimeout(() => {
        setIsBlasting(false);
      }, 500);
    } catch (e) {
      console.error("Failed to send sound:", e);
      setIsBlasting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFBEB] p-4 md:p-8 font-sans selection:bg-[#FF4E2B] selection:text-white pb-24 overflow-x-hidden">
      {/* Real-time Notification */}
      <AnimatePresence>
        {incomingSound && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4"
          >
            <div className="bg-white border-2 border-[#111827] p-4 shadow-[8px_8px_0px_0px_#111827] rounded-2xl flex items-center gap-4">
              <motion.span 
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="text-5xl"
              >
                {incomingSound.emoji}
              </motion.span>
              <div>
                <p className="font-black uppercase text-[10px] tracking-widest text-[#FF4E2B]">Incoming Noise!</p>
                <p className="font-bold text-lg leading-tight text-[#111827]">{incomingSound.from} blasted a {incomingSound.name}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <header className="flex justify-between items-center bg-white/50 backdrop-blur-sm border-2 border-[#111827] p-4 rounded-3xl shadow-[4px_4px_0px_0px_#111827]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#FF4E2B] rounded-2xl flex items-center justify-center shadow-[4px_4px_0px_0px_#111827] border-2 border-[#111827]">
              <Volume2 className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-3xl font-black text-[#111827] tracking-tighter uppercase italic">NOISEY</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 px-2 border-r-2 border-[#111827]">
              <div className="text-right hidden sm:block">
                <p className="font-black uppercase text-[10px] leading-tight text-[#111827]">{user?.displayName}</p>
                <p className="text-[10px] font-bold text-[#FF4E2B] opacity-70">CREW MEMBER</p>
              </div>
              <img src={user?.photoURL || ''} alt="" className="w-10 h-10 border-2 border-[#111827] rounded-full" referrerPolicy="no-referrer" />
            </div>
            <button 
              onClick={logout}
              className="p-2 hover:text-[#FF4E2B] transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Sounds (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-xl font-black text-[#111827] flex items-center gap-2">
              <Music className="w-5 h-5 text-[#FF4E2B]" />
              <span className="bg-[#FFE000] px-2 py-0.5 rounded leading-none">PICK A SOUND</span>
            </h2>
            
            <div className="grid grid-cols-2 gap-4">
              {SOUNDS.map((sound) => (
                <button
                  key={sound.id}
                  onClick={() => setSelectedSound(sound)}
                  className={cn(
                    'relative p-4 rounded-3xl border-2 border-[#111827] shadow-[4px_4px_0px_0px_#111827] transition-all flex flex-col items-center gap-2',
                    sound.color,
                    selectedSound?.id === sound.id ? 'ring-4 ring-[#111827] ring-offset-2' : 'hover:-translate-y-1'
                  )}
                >
                  <span className="text-4xl">{sound.emoji}</span>
                  <span className="font-black text-[10px] uppercase tracking-wider text-[#111827]">{sound.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Center Column: Blast area (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center gap-8 min-h-[400px]">
             <div className="relative">
                {/* Decorative pulses */}
                <AnimatePresence>
                  {isBlasting && (
                    <motion.div 
                      initial={{ scale: 0.8, opacity: 0.5 }}
                      animate={{ scale: 1.5, opacity: 0 }}
                      className="absolute inset-0 bg-[#FF4E2B] rounded-full"
                    />
                  )}
                </AnimatePresence>
                <div className="absolute inset-0 w-80 h-80 -m-8 bg-yellow-200 rounded-full opacity-30 blur-2xl"></div>
                
                <button 
                  disabled={selectedFriends.length === 0 || !selectedSound}
                  onClick={blastSound}
                  className={cn(
                    "relative w-64 h-64 rounded-full border-8 border-[#111827] flex flex-col items-center justify-center transition-all group",
                    selectedFriends.length > 0 && selectedSound 
                      ? "bg-[#FF4E2B] shadow-[0px_16px_0px_0px_#992E1A] hover:translate-y-2 hover:shadow-[0px_8px_0px_0px_#992E1A] active:translate-y-4 active:shadow-none"
                      : "bg-[#111827]/10 border-dashed border-zinc-300 grayscale cursor-not-allowed opacity-50 shadow-none"
                  )}
                >
                  <span className="text-7xl mb-2 group-hover:scale-110 transition-transform">
                    {selectedSound?.emoji || '🔇'}
                  </span>
                  <span className="text-white font-black text-3xl tracking-tighter uppercase leading-none">
                    {selectedSound ? 'BLAST IT!' : 'READY...'}
                  </span>
                </button>
              </div>

              <div className="bg-white border-2 border-[#111827] p-4 rounded-2xl w-full text-center shadow-[4px_4px_0px_0px_#111827]">
                <p className="font-bold text-[#111827] uppercase text-sm">
                  {selectedFriends.length > 0 && selectedSound ? (
                    <>Sending <span className="text-[#FF00D6]">{selectedSound.name}</span> to <span className="text-[#00D1FF]">{selectedFriends.length} FRIENDS</span></>
                  ) : (
                    <span className="opacity-40">{selectedFriends.length === 0 ? 'SELECT TARGETS' : 'SELECT NOISE'}</span>
                  )}
                </p>
              </div>
          </div>

          {/* Right Column: Crew (3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[#111827] uppercase flex items-center gap-2">
                <Users className="w-5 h-5 text-[#FF4E2B]" /> Target Crew
              </h2>
              {selectedFriends.length > 0 && (
                <button 
                  onClick={() => setSelectedFriends([])}
                  className="text-[10px] font-black uppercase text-[#FF4E2B] hover:underline"
                >
                  CLEAR ({selectedFriends.length})
                </button>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input 
                  type="text" 
                  placeholder="ID HUNT..." 
                  className="w-full border-2 border-[#111827] p-3 pl-10 rounded-2xl font-bold focus:outline-none bg-white uppercase text-xs"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>

              <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                {(searchResults.length > 0 ? searchResults : friends).map((friend) => (
                  <FriendItem 
                    key={friend.uid} 
                    friend={friend} 
                    isSelected={selectedFriends.some(f => f.uid === friend.uid)}
                    onToggle={toggleFriend} 
                  />
                ))}
                {friends.length === 0 && !loading && (
                   <div className="text-center py-8 border-2 border-[#111827] border-dashed rounded-2xl opacity-40">
                      <p className="font-black uppercase text-sm">NO TARGETS</p>
                   </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #111827; border-radius: 10px; }
      `}</style>
    </div>
  );
}

function LoginPage() {
  return (
    <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center p-4 selection:bg-[#FF4E2B] selection:text-white">
      <div className="max-w-md w-full bg-white border-2 border-[#111827] p-8 md:p-12 shadow-[12px_12px_0px_0px_#111827] rounded-[40px] flex flex-col items-center text-center gap-10">
        <div className="space-y-4">
          <div className="w-20 h-20 bg-[#FF4E2B] rounded-3xl mx-auto flex items-center justify-center shadow-[6px_6px_0px_0px_#111827] border-2 border-[#111827]">
            <Volume2 className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-5xl font-black text-[#111827] tracking-tighter uppercase italic">
            NOISEY
          </h1>
          <p className="font-bold text-xs bg-[#FFE000] text-[#111827] px-2 py-0.5 rounded uppercase tracking-widest">
            Broadcast the Chaos
          </p>
        </div>

        <div className="space-y-8 w-full">
          <p className="font-bold text-[#111827] uppercase tracking-tight text-sm">
            Tired of quiet chat rooms?<br/>Send instant high-fidelity noise to your crew in real-time.
          </p>
          <button 
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-4 bg-[#FF4E2B] text-white border-2 border-[#111827] p-4 rounded-2xl font-black uppercase text-xl hover:translate-y-1 hover:shadow-none shadow-[6px_6px_0px_0px_#111827] transition-all active:translate-y-2 group"
          >
            <Users className="w-6 h-6" />
            Join the Crew
          </button>
        </div>

        <div className="flex flex-col gap-2 opacity-50">
          <p className="text-zinc-400 text-[10px] font-black uppercase tracking-[0.3em]">
            SECURE ACCESS ONLY
          </p>
          <div className="flex justify-center gap-1">
             {[...Array(8)].map((_, i) => <div key={i} className="w-1 h-3 bg-zinc-200 rounded-full" />)}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthConsumer />
    </AuthProvider>
  );
}

function AuthConsumer() {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
      <div className="text-4xl font-black text-[#111827] animate-pulse uppercase tracking-tighter italic shadow-sm bg-white px-4 py-2 rounded-2xl border-2 border-[#111827]">Loading...</div>
    </div>
  );

  return user ? <MainApp /> : <LoginPage />;
}
