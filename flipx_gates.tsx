import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Coins,
  Trophy,
  History,
  LogOut,
  Volume2,
  VolumeX,
  Sparkles,
  User,
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  Gift,
  X,
  CheckCircle2,
  Plus,
  Crown,
  ChevronDown,
  ChevronUp,
  KeyRound,
} from 'lucide-react';

// ==========================================
// 1. CONSTANTS & STORAGE HELPERS
// ==========================================
const USERS_KEY = 'flipx_users';
const SESSION_KEY = 'flipx_session';
const GUEST_KEY = 'flipx_guest';

const ENTRY_COST = 100;
const WIN_REWARD = 200;
const DEMO_INITIAL_COINS = 300;
const FULL_INITIAL_COINS = 500;
const INSTANT_REFILL_COINS = 300;
const DAILY_BONUS_COINS = 500;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

// Unbiased cryptographic random gate selector (0, 1, or 2)
function getFairWinningGate() {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    const maxUnbiased = Math.floor(4294967296 / 3) * 3;
    do {
      window.crypto.getRandomValues(arr);
    } while (arr[0] >= maxUnbiased);
    return arr[0] % 3;
  }
  return Math.floor(Math.random() * 3);
}

// ==========================================
// 2. WEB AUDIO SYNTHESIZED SOUND EFFECTS
// ==========================================
function useSound(muted) {
  const ctxRef = useRef(null);

  const getCtx = useCallback(() => {
    if (muted) return null;
    try {
      if (!ctxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctxRef.current = new AudioCtx();
      }
      if (ctxRef.current && ctxRef.current.state === 'suspended') {
        ctxRef.current.resume().catch(() => {});
      }
      return ctxRef.current;
    } catch {
      return null;
    }
  }, [muted]);

  const playClick = useCallback(() => {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }, [getCtx]);

  const playWin = useCallback(() => {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + i * 0.065 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.42);
    });
  }, [getCtx]);

  const playThud = useCallback(() => {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }, [getCtx]);

  const playBonus = useCallback(() => {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.07 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.32);
    });
  }, [getCtx]);

  return { playClick, playWin, playThud, playBonus };
}

// ==========================================
// 3. CUSTOM FLIPX GATES SVG LOGO
// ==========================================
function BrandLogo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#13131A] shadow-[0_0_20px_rgba(212,175,55,0.22)] ${
          compact ? 'w-9 h-9' : 'w-12 h-12'
        }`}
      >
        <svg viewBox="0 0 40 40" className="w-[74%] h-[74%]" aria-hidden="true">
          <defs>
            <linearGradient id="flipxLogoGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5D77A" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#9E7318" />
            </linearGradient>
          </defs>
          <path
            d="M8 8L32 32M32 8L8 32"
            stroke="url(#flipxLogoGold)"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle
            cx="20"
            cy="20"
            r="8.5"
            fill="#09090D"
            stroke="url(#flipxLogoGold)"
            strokeWidth="2.8"
          />
          <circle cx="20" cy="20" r="3.6" fill="url(#flipxLogoGold)" />
        </svg>
      </div>
      <div className="leading-none">
        <div
          className={`font-black tracking-[0.14em] text-[#F5F2EA] ${
            compact ? 'text-sm sm:text-lg' : 'text-2xl'
          }`}
        >
          FLIP
          <span className="text-transparent bg-clip-text bg-gradient-to-br from-[#F5D77A] via-[#D4AF37] to-[#9E7318]">
            X
          </span>
        </div>
        <div
          className={`font-bold tracking-[0.26em] text-[#D4AF37] ${
            compact ? 'text-[7px] sm:text-[8px] mt-0.5' : 'text-[10px] mt-1'
          }`}
        >
          GATES
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. LOAD INITIAL SESSION FROM localStorage
// ==========================================
function loadInitialSession() {
  try {
    const session = localStorage.getItem(SESSION_KEY);
    if (!session) return null;
    if (session === 'guest') {
      const guest = readJSON(GUEST_KEY, null);
      if (guest) return guest;
      const freshGuest = {
        id: 'guest',
        name: 'Demo Guest',
        email: 'demo@flipxgates.local',
        isGuest: true,
        coins: DEMO_INITIAL_COINS,
        bestBalance: DEMO_INITIAL_COINS,
        history: [],
      };
      writeJSON(GUEST_KEY, freshGuest);
      return freshGuest;
    }
    const users = readJSON(USERS_KEY, []);
    return users.find((u) => u.id === session) || null;
  } catch {
    return null;
  }
}

// ==========================================
// 5. MAIN APPLICATION
// ==========================================
export default function App() {
  const [currentUser, setCurrentUser] = useState(loadInitialSession);
  const [authMode, setAuthMode] = useState('signup'); // 'signup' | 'login'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');

  // Clean 2-tab navigation: 'play' | 'profile'
  const [tab, setTab] = useState('play');
  const [muted, setMuted] = useState(false);

  // Collapsible Game History tucked inside Profile
  const [historyExpanded, setHistoryExpanded] = useState(false);

  // Modals
  const [showAddCoinsModal, setShowAddCoinsModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeDismissedAt, setUpgradeDismissedAt] = useState(0);

  // Game round states
  const [status, setStatus] = useState('idle'); // 'idle' | 'opening' | 'revealed'
  const [pickedGate, setPickedGate] = useState(null);
  const [winningGate, setWinningGate] = useState(null);
  const [banner, setBanner] = useState({
    text: 'Tap any golden vault to reveal the hidden Trophy!',
    type: 'idle',
  });
  const [particles, setParticles] = useState([]);

  const sound = useSound(muted);

  // Persist user record atomically to localStorage
  const persistUser = useCallback((updatedUser) => {
    if (updatedUser.isGuest || updatedUser.id === 'guest') {
      writeJSON(GUEST_KEY, updatedUser);
    } else {
      const users = readJSON(USERS_KEY, []);
      const idx = users.findIndex((u) => u.id === updatedUser.id);
      if (idx >= 0) {
        users[idx] = updatedUser;
      } else {
        users.push(updatedUser);
      }
      writeJSON(USERS_KEY, users);
    }
  }, []);

  // Automatically trigger Demo-to-Full upgrade prompt after 2+ rounds or < 100 coins
  useEffect(() => {
    if (!currentUser || !currentUser.isGuest) return;
    if (showAddCoinsModal) return;
    const roundsPlayed = (currentUser.history || []).length;
    const lowCoins = currentUser.coins < ENTRY_COST;
    const shouldPrompt =
      (lowCoins || roundsPlayed >= 2) && roundsPlayed >= upgradeDismissedAt;

    if (shouldPrompt && status !== 'opening') {
      const timer = setTimeout(() => {
        setShowUpgradeModal(true);
      }, status === 'revealed' ? 750 : 250);
      return () => clearTimeout(timer);
    }
  }, [currentUser, status, upgradeDismissedAt, showAddCoinsModal]);

  // ==========================================
  // 6. AUTHENTICATION HANDLERS
  // ==========================================
  const handleSignUp = (e) => {
    e.preventDefault();
    setAuthError('');
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!name) return setAuthError('Please enter your name.');
    if (!email || !email.includes('@')) return setAuthError('Please enter a valid email address.');
    if (password.length < 4) return setAuthError('Password must be at least 4 characters.');

    const users = readJSON(USERS_KEY, []);
    if (users.some((u) => u.email === email)) {
      return setAuthError('An account with this email already exists. Please Log In.');
    }

    const wasGuest = currentUser && currentUser.isGuest;
    const newUser = {
      id: `u-${Date.now()}`,
      name,
      email,
      password,
      isGuest: false,
      coins: FULL_INITIAL_COINS,
      bestBalance: FULL_INITIAL_COINS,
      history: wasGuest ? [...(currentUser.history || [])] : [],
    };

    writeJSON(USERS_KEY, [...users, newUser]);
    localStorage.setItem(SESSION_KEY, newUser.id);
    localStorage.removeItem(GUEST_KEY);

    setCurrentUser(newUser);
    setShowUpgradeModal(false);
    setUpgradeDismissedAt(0);
    setForm({ name: '', email: '', password: '' });
    setTab('play');
    setStatus('idle');
    setPickedGate(null);
    setWinningGate(null);
    setBanner({
      text: `Welcome, ${newUser.name}! 500 free virtual coins unlocked.`,
      type: 'win',
    });
    sound.playBonus();
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setAuthError('');
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email || !password) return setAuthError('Please enter your email and password.');

    const users = readJSON(USERS_KEY, []);
    const found = users.find((u) => u.email === email);
    if (!found) return setAuthError('Account not found. Please Sign Up first.');
    if (found.password !== password) return setAuthError('Incorrect password. Please try again.');

    localStorage.setItem(SESSION_KEY, found.id);
    localStorage.removeItem(GUEST_KEY);

    setCurrentUser(found);
    setShowUpgradeModal(false);
    setForm({ name: '', email: '', password: '' });
    setTab('play');
    setStatus('idle');
    setPickedGate(null);
    setWinningGate(null);
    setBanner({
      text: `Welcome back, ${found.name}! Choose a vault to play.`,
      type: 'idle',
    });
    sound.playClick();
  };

  const handleDemoGuest = () => {
    const freshGuest = {
      id: 'guest',
      name: 'Demo Guest',
      email: 'demo@flipxgates.local',
      isGuest: true,
      coins: DEMO_INITIAL_COINS,
      bestBalance: DEMO_INITIAL_COINS,
      history: [],
    };
    writeJSON(GUEST_KEY, freshGuest);
    localStorage.setItem(SESSION_KEY, 'guest');

    setAuthError('');
    setCurrentUser(freshGuest);
    setShowUpgradeModal(false);
    setUpgradeDismissedAt(0);
    setTab('play');
    setStatus('idle');
    setPickedGate(null);
    setWinningGate(null);
    setBanner({
      text: 'Demo Mode: 300 free virtual coins ready!',
      type: 'idle',
    });
    sound.playClick();
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(GUEST_KEY);
    } catch {
      // ignore
    }
    setCurrentUser(null);
    setShowUpgradeModal(false);
    setShowAddCoinsModal(false);
    setHistoryExpanded(false);
    setUpgradeDismissedAt(0);
    setTab('play');
    setStatus('idle');
    setPickedGate(null);
    setWinningGate(null);
    setParticles([]);
    setAuthError('');
    setForm({ name: '', email: '', password: '' });
    setBanner({
      text: 'Tap any golden vault to reveal the hidden Trophy!',
      type: 'idle',
    });
  };

  // ==========================================
  // 7. FREE VIRTUAL COIN REFILL HANDLER
  // ==========================================
  const handleAddFreeCoins = (amount, label) => {
    if (!currentUser) return;
    sound.playBonus();
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const nextCoins = prev.coins + amount;
      const updated = {
        ...prev,
        coins: nextCoins,
        bestBalance: Math.max(prev.bestBalance || 0, nextCoins),
      };
      persistUser(updated);
      return updated;
    });
    setShowAddCoinsModal(false);
    setStatus('idle');
    setPickedGate(null);
    setWinningGate(null);
    setBanner({
      text: `+${amount} Free Virtual Coins added (${label})!`,
      type: 'win',
    });
  };

  // ==========================================
  // 8. WIN PARTICLE BURST
  // ==========================================
  const triggerParticles = useCallback(() => {
    const colors = ['#F5D77A', '#D4AF37', '#FFFFFF', '#34D399', '#FDE68A'];
    const burst = Array.from({ length: 28 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.24;
      const dist = 65 + Math.random() * 105;
      return {
        id: `${Date.now()}-${i}`,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 18,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
      };
    });
    setParticles(burst);
    setTimeout(() => setParticles([]), 920);
  }, []);

  // ==========================================
  // 9. 3-GATE TROPHY GAMEPLAY (ATOMIC UPDATES)
  // ==========================================
  const handleSelectGate = (gateIndex) => {
    if (status !== 'idle' || !currentUser) return;

    if (currentUser.coins < ENTRY_COST) {
      setShowAddCoinsModal(true);
      return;
    }

    sound.playClick();
    setStatus('opening');
    setPickedGate(gateIndex);

    // Unbiased cryptographic result
    const trophyGate = getFairWinningGate();
    const isWin = gateIndex === trophyGate;
    setWinningGate(trophyGate);

    // Atomic state + localStorage update
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const afterEntry = prev.coins - ENTRY_COST;
      const finalCoins = Math.max(0, isWin ? afterEntry + WIN_REWARD : afterEntry);
      const roundEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        picked: gateIndex + 1,
        trophy: trophyGate + 1,
        isWin,
      };
      const updated = {
        ...prev,
        coins: finalCoins,
        bestBalance: Math.max(prev.bestBalance || 0, finalCoins),
        history: [roundEntry, ...(prev.history || [])].slice(0, 80),
      };
      persistUser(updated);
      return updated;
    });

    // Smooth 3D reveal
    setTimeout(() => {
      setStatus('revealed');
      if (isWin) {
        sound.playWin();
        triggerParticles();
        setBanner({
          text: `TROPHY FOUND! Vault ${gateIndex + 1} awarded +200 virtual coins!`,
          type: 'win',
        });
      } else {
        sound.playThud();
        setBanner({
          text: `Vault ${gateIndex + 1} was empty. Trophy was inside Vault ${trophyGate + 1}.`,
          type: 'lose',
        });
      }
    }, 340);
  };

  const handlePlayAgain = () => {
    sound.playClick();
    setStatus('idle');
    setPickedGate(null);
    setWinningGate(null);
    setBanner({
      text: 'Tap any golden vault to reveal the hidden Trophy!',
      type: 'idle',
    });
  };

  // ==========================================
  // 10. AUTH SCREEN (SIGN UP / LOG IN / DEMO)
  // ==========================================
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#09090D] text-[#F5F2EA] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[320px] rounded-full bg-[#D4AF37]/15 blur-[125px]" />
        </div>

        <div className="relative z-10 w-full max-w-sm rounded-3xl bg-[#13131A] border border-[#D4AF37]/30 p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center mb-6">
            <BrandLogo />
            <p className="mt-3 text-xs text-[#A8A49A]">
              3 Golden Vaults • 1 Hidden Trophy • Free Entertainment
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#09090D] border border-[#262632] mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-sm font-bold transition ${
                authMode === 'signup'
                  ? 'bg-gradient-to-r from-[#C89B2B] to-[#F5D77A] text-[#09090D]'
                  : 'text-[#9E9EA8] hover:text-white'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-sm font-bold transition ${
                authMode === 'login'
                  ? 'bg-gradient-to-r from-[#C89B2B] to-[#F5D77A] text-[#09090D]'
                  : 'text-[#9E9EA8] hover:text-white'
              }`}
            >
              Log In
            </button>
          </div>

          <form onSubmit={authMode === 'signup' ? handleSignUp : handleLogin} className="space-y-3.5">
            {authMode === 'signup' && (
              <div className="relative">
                <User className="w-4 h-4 text-[#7A7A86] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your Name"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#09090D] border border-[#262632] text-sm text-[#F5F2EA] placeholder-[#5E5E6A] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-[#7A7A86] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email Address"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#09090D] border border-[#262632] text-sm text-[#F5F2EA] placeholder-[#5E5E6A] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-[#7A7A86] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Password"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#09090D] border border-[#262632] text-sm text-[#F5F2EA] placeholder-[#5E5E6A] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {authError && (
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium text-center">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#A6781E] via-[#F5D77A] to-[#D4AF37] text-[#09090D] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition shadow-lg"
            >
              {authMode === 'signup' ? 'Create Free Account (500 Coins)' : 'Log In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#262632]" />
            <span className="text-[11px] uppercase tracking-wider text-[#7A7A86]">or</span>
            <div className="flex-1 h-px bg-[#262632]" />
          </div>

          <button
            type="button"
            onClick={handleDemoGuest}
            className="w-full py-3 rounded-xl bg-[#1A1A24] border border-[#30303E] text-sm font-bold text-[#F5F2EA] hover:border-[#D4AF37]/60 transition"
          >
            Try Demo (300 Coins)
          </button>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#7F7F8A] text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>100% Free-to-Play • Virtual coins only</span>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 11. COMPUTED PROFILE & HISTORY STATS
  // ==========================================
  const historyList = currentUser.history || [];
  const totalRounds = historyList.length;
  const totalWins = historyList.filter((h) => h.isWin).length;
  const winRate = totalRounds > 0 ? Math.round((totalWins / totalRounds) * 100) : 0;
  const bestBalance = Math.max(currentUser.bestBalance || 0, currentUser.coins);
  const isLowCoins = currentUser.coins < ENTRY_COST;

  // ==========================================
  // 12. MAIN 2-TAB APP (PLAY & PROFILE)
  // ==========================================
  return (
    <div className="min-h-screen bg-[#09090D] text-[#F5F2EA] relative pb-12">
      <style>{`
        .vault-perspective {
          perspective: 1100px;
        }
        .vault-card-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transition: transform 0.68s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .vault-card-inner.is-flipped {
          transform: rotateY(180deg);
        }
        .vault-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .vault-back {
          transform: rotateY(180deg);
        }
        @keyframes seamPulse {
          0%, 100% {
            opacity: 0.45;
            box-shadow: 0 0 8px rgba(245, 215, 122, 0.55), 0 0 18px rgba(212, 175, 55, 0.35);
          }
          50% {
            opacity: 1;
            box-shadow: 0 0 14px rgba(245, 215, 122, 0.95), 0 0 28px rgba(212, 175, 55, 0.7);
          }
        }
        @keyframes sparkleFloat {
          0%, 100% { transform: translateY(0px) scale(0.8); opacity: 0.25; }
          50% { transform: translateY(-7px) scale(1.2); opacity: 0.95; }
        }
        @keyframes flipxParticle {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0); opacity: 0; }
        }
        .seam-glow {
          animation: seamPulse 2.4s ease-in-out infinite;
        }
        .sparkle-dot {
          animation: sparkleFloat 2.8s ease-in-out infinite;
        }
      `}</style>

      {/* Subtle Ambient Gold Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[580px] h-[320px] rounded-full bg-[#D4AF37]/14 blur-[130px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#1E1E28] bg-[#09090D]/90 backdrop-blur-xl">
        <div className="max-w-2xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <BrandLogo compact />

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Coin Balance Pill */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#13131A] border border-[#D4AF37]/50 shadow-[0_0_12px_rgba(212,175,55,0.16)]">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F5D77A]" />
              <span className="text-xs sm:text-sm font-black text-[#F5F2EA] tabular-nums">
                {currentUser.coins.toLocaleString()}
              </span>
            </div>

            {/* Prominent Glowing "+ Add Coins" Pill */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowAddCoinsModal(true);
              }}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-gradient-to-r from-[#B88A24] via-[#F5D77A] to-[#D4AF37] text-[#09090D] text-[11px] sm:text-xs font-black shadow-[0_0_16px_rgba(245,215,122,0.4)] hover:brightness-110 active:scale-95 transition"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Add Coins</span>
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-2 rounded-full bg-[#13131A] border border-[#262634] text-[#A8A49A] hover:text-[#F5F2EA] transition"
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-2xl mx-auto px-4 pt-5">
        {/* Clean 2-Tab Navigation: Play & Profile */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#13131A] border border-[#242430] mb-5">
          <button
            type="button"
            onClick={() => setTab('play')}
            className={`py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
              tab === 'play'
                ? 'bg-gradient-to-r from-[#B88A24] via-[#F5D77A] to-[#D4AF37] text-[#09090D] shadow-md'
                : 'text-[#A1A1AA] hover:text-[#F5F2EA]'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Play
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
              tab === 'profile'
                ? 'bg-gradient-to-r from-[#B88A24] via-[#F5D77A] to-[#D4AF37] text-[#09090D] shadow-md'
                : 'text-[#A1A1AA] hover:text-[#F5F2EA]'
            }`}
          >
            <User className="w-4 h-4" />
            Profile
          </button>
        </div>

        {/* ==================== PLAY TAB ==================== */}
        {tab === 'play' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-[#13131A] border border-[#D4AF37]/30 p-4 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.65)] relative overflow-hidden">
              {/* Win Confetti / Gold Particle Burst */}
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="absolute top-1/2 left-1/2 rounded-full pointer-events-none z-30"
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                    '--tx': `${p.tx}px`,
                    '--ty': `${p.ty}px`,
                    animation: 'flipxParticle 0.88s ease-out forwards',
                  }}
                />
              ))}

              {/* Subtle Header Badge */}
              <div className="flex flex-col items-center text-center mb-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#09090D] border border-[#D4AF37]/40 text-xs font-bold text-[#F5D77A] shadow-inner">
                  <span>100 Coins / Open</span>
                  <span className="text-[#52525E]">•</span>
                  <span className="text-emerald-400">Win +200 Coins</span>
                </div>
                <p className="mt-2 text-[11px] text-[#A8A49A]">
                  Golden rewards glow behind one secret vault
                </p>
              </div>

              {/* 3 Ultra-Attractive 3D "Gold Reward Vault" Gates */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-5 mb-6">
                {[0, 1, 2].map((gateIndex) => {
                  const isFlipped = status === 'revealed';
                  const isTrophy = winningGate === gateIndex;
                  const isPicked = pickedGate === gateIndex;
                  const canClick = status === 'idle' && !isLowCoins;

                  return (
                    <div key={gateIndex} className="flex flex-col items-center gap-2.5">
                      <button
                        type="button"
                        disabled={!canClick}
                        onClick={() => handleSelectGate(gateIndex)}
                        className={`vault-perspective group relative aspect-[3/4.2] w-full rounded-t-[54px] sm:rounded-t-[72px] rounded-b-2xl focus:outline-none transition-all duration-300 ${
                          canClick
                            ? 'hover:-translate-y-2 cursor-pointer'
                            : 'cursor-default'
                        }`}
                      >
                        {/* Backlight Aura glowing from behind the vault */}
                        <div
                          className={`absolute -inset-1 rounded-t-[56px] sm:rounded-t-[74px] rounded-b-2xl bg-gradient-to-t from-[#D4AF37]/30 via-[#F5D77A]/20 to-transparent blur-md transition-opacity duration-300 ${
                            canClick ? 'opacity-45 group-hover:opacity-100' : 'opacity-20'
                          }`}
                        />

                        <div className={`vault-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                          {/* FRONT FACE: Ornate Double-Door Golden Treasure Vault */}
                          <div
                            className={`vault-face rounded-t-[54px] sm:rounded-t-[72px] rounded-b-2xl border-2 overflow-hidden flex flex-col items-center justify-center shadow-[0_16px_34px_rgba(0,0,0,0.8)] transition-all ${
                              isPicked && status === 'opening'
                                ? 'border-[#F5D77A] shadow-[0_0_32px_rgba(245,215,122,0.75)]'
                                : 'border-[#D4AF37]/75 group-hover:border-[#F5D77A] group-hover:shadow-[0_0_28px_rgba(245,215,122,0.45)]'
                            }`}
                            style={{
                              background:
                                'linear-gradient(165deg, #2E2514 0%, #16151C 38%, #0B0B10 100%)',
                            }}
                          >
                            {/* Inner Beveled Gold Arch Frame */}
                            <div className="absolute inset-[5px] sm:inset-[6px] rounded-t-[48px] sm:rounded-t-[64px] rounded-b-xl border border-[#D4AF37]/40 pointer-events-none" />

                            {/* Split Double-Door Panels */}
                            <div className="absolute inset-0 flex pointer-events-none">
                              <div className="w-1/2 h-full border-r border-[#D4AF37]/20 bg-gradient-to-r from-[#09090D]/55 via-transparent to-[#F5D77A]/5" />
                              <div className="w-1/2 h-full border-l border-[#D4AF37]/20 bg-gradient-to-l from-[#09090D]/55 via-transparent to-[#F5D77A]/5" />
                            </div>

                            {/* Radiant Center Seam Light Rays (Reward World Glow) */}
                            <div className="seam-glow absolute top-3 bottom-3 left-1/2 -translate-x-1/2 w-[2px] sm:w-[3px] bg-gradient-to-b from-transparent via-[#F5D77A] to-transparent pointer-events-none" />

                            {/* Floating Sparkle Dust */}
                            <span
                              className="sparkle-dot absolute top-[22%] left-[24%] w-1 h-1 rounded-full bg-[#F5D77A]"
                              style={{ animationDelay: `${gateIndex * 0.4}s` }}
                            />
                            <span
                              className="sparkle-dot absolute top-[68%] right-[22%] w-1.5 h-1.5 rounded-full bg-[#FDE68A]"
                              style={{ animationDelay: `${gateIndex * 0.6 + 0.3}s` }}
                            />
                            <span
                              className="sparkle-dot absolute bottom-[18%] left-[28%] w-1 h-1 rounded-full bg-white"
                              style={{ animationDelay: `${gateIndex * 0.5 + 0.8}s` }}
                            />

                            {/* Embossed Gold Vault Crown / Keyhole Crest */}
                            <div className="relative z-10 flex flex-col items-center">
                              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border-2 border-[#F5D77A]/85 bg-gradient-to-b from-[#2A210F] via-[#12100B] to-[#09090D] flex items-center justify-center shadow-[0_0_22px_rgba(245,215,122,0.45),inset_0_0_12px_rgba(245,215,122,0.22)] group-hover:scale-105 transition-transform">
                                <Crown className="w-5 h-5 sm:w-7 sm:h-7 text-[#F5D77A] drop-shadow-[0_0_8px_rgba(245,215,122,0.8)]" />
                              </div>
                              <div className="mt-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#09090D]/80 border border-[#D4AF37]/45">
                                <KeyRound className="w-2.5 h-2.5 text-[#F5D77A]" />
                                <span className="text-[8px] sm:text-[9px] font-black tracking-[0.16em] text-[#F5D77A]">
                                  OPEN
                                </span>
                              </div>
                            </div>

                            {/* Bottom Metallic Threshold Bar */}
                            <div className="absolute bottom-0 inset-x-0 h-2 bg-gradient-to-r from-[#8B6517] via-[#F5D77A] to-[#8B6517] opacity-75" />
                          </div>

                          {/* BACK FACE: Radiant Golden Trophy or Empty Obsidian Vault */}
                          <div
                            className={`vault-face vault-back rounded-t-[54px] sm:rounded-t-[72px] rounded-b-2xl border-2 flex flex-col items-center justify-center p-2 sm:p-3 overflow-hidden ${
                              isTrophy
                                ? 'border-[#F5D77A] shadow-[0_0_36px_rgba(245,215,122,0.6)]'
                                : isPicked
                                ? 'border-red-400/55'
                                : 'border-[#2D2D3B]'
                            }`}
                            style={{
                              background: isTrophy
                                ? 'radial-gradient(circle at center, #5A4111 0%, #241A08 55%, #09090D 100%)'
                                : 'linear-gradient(180deg, #16161F 0%, #0D0D13 100%)',
                            }}
                          >
                            {isTrophy ? (
                              <>
                                <Trophy className="w-10 h-10 sm:w-14 sm:h-14 text-[#F5D77A] drop-shadow-[0_0_18px_rgba(245,215,122,0.95)] mb-1.5" />
                                <span className="text-[11px] sm:text-xs font-black tracking-wider text-[#F5D77A]">
                                  TROPHY!
                                </span>
                                <span className="mt-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[10px] sm:text-xs font-black text-emerald-300">
                                  +200
                                </span>
                              </>
                            ) : (
                              <>
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1E1E28] border border-[#323242] flex items-center justify-center mb-1.5">
                                  <X className="w-5 h-5 sm:w-6 sm:h-6 text-[#6E6E7D]" />
                                </div>
                                <span className="text-[11px] sm:text-xs font-bold text-[#8B8B98]">
                                  Empty
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Clear Vault Label & Entry Cost Badge */}
                      <div className="text-center leading-tight">
                        <div className="text-[11px] sm:text-xs font-black tracking-[0.14em] text-[#F5F2EA]">
                          VAULT {gateIndex + 1}
                        </div>
                        <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#D4AF37]">
                          <Coins className="w-2.5 h-2.5" />
                          100 Coins
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Result / Status Banner */}
              <div
                className={`w-full py-3 px-4 rounded-2xl text-center text-xs sm:text-sm font-bold border mb-4 transition ${
                  banner.type === 'win'
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : banner.type === 'lose'
                    ? 'bg-[#1A1A24] border-[#323242] text-[#E6E2D6]'
                    : 'bg-[#09090D] border-[#262634] text-[#B8B4A8]'
                }`}
              >
                {status === 'opening' ? `Unlocking Vault ${pickedGate + 1}...` : banner.text}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                {status === 'revealed' && !isLowCoins && (
                  <button
                    type="button"
                    onClick={handlePlayAgain}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#A6781E] via-[#F5D77A] to-[#D4AF37] text-[#09090D] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition shadow-lg"
                  >
                    <Sparkles className="w-4 h-4" />
                    Play Again
                  </button>
                )}

                {isLowCoins && (
                  <button
                    type="button"
                    onClick={() => setShowAddCoinsModal(true)}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-[#09090D] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition shadow-lg"
                  >
                    <Gift className="w-4 h-4" />
                    Add Free Coins
                  </button>
                )}
              </div>
            </div>

            <p className="text-center text-[11px] text-[#7A7A86] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Fair cryptographic randomness • Virtual coins only (no real money).
            </p>
          </div>
        )}

        {/* ==================== PROFILE TAB ==================== */}
        {tab === 'profile' && (
          <div className="space-y-4">
            {/* User Identity Card */}
            <div className="p-5 sm:p-6 rounded-3xl bg-[#13131A] border border-[#D4AF37]/30 flex items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#F5D77A] via-[#D4AF37] to-[#8C6516] p-[2px] shrink-0">
                  <div className="w-full h-full rounded-full bg-[#09090D] flex items-center justify-center text-lg sm:text-xl font-black text-[#F5D77A]">
                    {currentUser.name.slice(0, 2).toUpperCase()}
                  </div>
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-black text-[#F5F2EA] truncate">
                    {currentUser.name}
                  </h2>
                  <p className="text-xs text-[#9E9EA8] truncate">{currentUser.email}</p>
                  <span
                    className={`inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide uppercase ${
                      currentUser.isGuest
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-400/35'
                        : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                    }`}
                  >
                    <Crown className="w-3 h-3" />
                    {currentUser.isGuest ? 'Demo Guest' : 'Free Profile'}
                  </span>
                </div>
              </div>
            </div>

            {/* Demo Upgrade Callout inside Profile */}
            {currentUser.isGuest && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#211B0F] to-[#13131A] border border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#E8E2D0]">
                  Upgrade to a <span className="font-bold text-[#F5D77A]">Free Profile</span> to
                  unlock 500 fresh virtual coins and save your stats permanently.
                </div>
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#B88A24] to-[#F5D77A] text-[#09090D] text-xs font-black hover:brightness-110 transition"
                >
                  Upgrade Free
                </button>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-[#13131A] border border-[#242430] text-center">
                <div className="text-[11px] text-[#9E9EA8]">Total Plays</div>
                <div className="text-xl font-black text-[#F5F2EA] mt-0.5">{totalRounds}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#13131A] border border-[#242430] text-center">
                <div className="text-[11px] text-[#9E9EA8]">Wins</div>
                <div className="text-xl font-black text-emerald-400 mt-0.5">{totalWins}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#13131A] border border-[#242430] text-center">
                <div className="text-[11px] text-[#9E9EA8]">Win Rate</div>
                <div className="text-xl font-black text-[#F5D77A] mt-0.5">{winRate}%</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#13131A] border border-[#242430] text-center">
                <div className="text-[11px] text-[#9E9EA8]">Best Balance</div>
                <div className="text-xl font-black text-[#F5D77A] mt-0.5 tabular-nums">
                  {bestBalance.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Profile Actions */}
            <div className="rounded-3xl bg-[#13131A] border border-[#242430] p-4 sm:p-5 space-y-3">
              {/* Sound Toggle */}
              <div className="flex items-center justify-between px-1 py-1">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#09090D] border border-[#262634] flex items-center justify-center text-[#F5D77A]">
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#F5F2EA]">Sound Effects</div>
                    <div className="text-[11px] text-[#8E8E98]">Vault chimes &amp; win fanfare</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className={`px-4 py-1.5 rounded-full text-xs font-black transition ${
                    !muted
                      ? 'bg-[#D4AF37] text-[#09090D]'
                      : 'bg-[#22222C] text-[#9E9EA8]'
                  }`}
                >
                  {!muted ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Add Free Coins Button */}
              <button
                type="button"
                onClick={() => setShowAddCoinsModal(true)}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#A6781E] via-[#F5D77A] to-[#D4AF37] text-[#09090D] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition shadow-md"
              >
                <Gift className="w-4 h-4" />
                Add Free Coins
              </button>

              {/* Logout Button */}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-3 rounded-2xl bg-red-500/12 border border-red-500/35 text-red-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-500/20 transition"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>

            {/* COLLAPSIBLE / HIDDEN GAME HISTORY SECTION */}
            <div className="rounded-3xl bg-[#13131A] border border-[#242430] overflow-hidden">
              <button
                type="button"
                onClick={() => setHistoryExpanded((v) => !v)}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#181822] transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#09090D] border border-[#D4AF37]/30 flex items-center justify-center text-[#F5D77A]">
                    <History className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-[#F5F2EA]">View Game History</div>
                    <div className="text-[11px] text-[#8E8E98]">
                      {historyExpanded ? 'Tap to hide' : `${totalRounds} saved rounds`}
                    </div>
                  </div>
                </div>
                {historyExpanded ? (
                  <ChevronUp className="w-5 h-5 text-[#F5D77A]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#9E9EA8]" />
                )}
              </button>

              {historyExpanded && (
                <div className="border-t border-[#1E1E28] max-h-72 overflow-y-auto">
                  {historyList.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#7A7A86]">
                      No rounds played yet. Open a vault in the Play tab!
                    </div>
                  ) : (
                    <div className="divide-y divide-[#1E1E28]">
                      {historyList.map((item) => (
                        <div
                          key={item.id}
                          className="px-5 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div>
                            <div className="font-bold text-[#F5F2EA]">
                              Vault {item.picked} • Trophy in Vault {item.trophy}
                            </div>
                            <div className="text-[11px] text-[#7A7A86] mt-0.5">{item.time}</div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-black tabular-nums ${
                              item.isWin
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-red-500/15 text-red-300 border border-red-500/30'
                            }`}
                          >
                            {item.isWin ? 'WIN +200' : 'MISS -100'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ==================== ADD FREE COINS MODAL ==================== */}
      {showAddCoinsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[#13131A] border border-[#D4AF37]/45 p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowAddCoinsModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-[#1C1C26] text-[#9E9EA8] hover:text-white transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center mb-5">
              <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/50 flex items-center justify-center mb-3 shadow-[0_0_24px_rgba(212,175,55,0.28)]">
                <Coins className="w-7 h-7 text-[#F5D77A]" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA]">Add Free Coins</h3>
              <p className="text-xs text-[#A8A49A] mt-1">
                Top up your virtual balance instantly and keep playing.
              </p>
            </div>

            <div className="space-y-3 mb-4">
              <button
                type="button"
                onClick={() => handleAddFreeCoins(INSTANT_REFILL_COINS, 'Instant Demo Refill')}
                className="w-full p-4 rounded-2xl bg-[#09090D] border border-[#D4AF37]/40 hover:border-[#F5D77A] flex items-center justify-between transition group"
              >
                <div className="text-left">
                  <div className="text-sm font-black text-[#F5F2EA] group-hover:text-[#F5D77A]">
                    +{INSTANT_REFILL_COINS} Free Coins
                  </div>
                  <div className="text-[11px] text-[#8E8E98]">Instant Demo Refill</div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-[#D4AF37]/15 text-[#F5D77A] text-xs font-black">
                  CLAIM
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleAddFreeCoins(DAILY_BONUS_COINS, 'Daily Bonus')}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#261E0E] to-[#121218] border border-[#F5D77A]/60 hover:brightness-110 flex items-center justify-between transition"
              >
                <div className="text-left">
                  <div className="text-sm font-black text-[#F5D77A]">
                    +{DAILY_BONUS_COINS} Free Coins
                  </div>
                  <div className="text-[11px] text-[#C8C0AA]">Daily Bonus Reward</div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#B88A24] to-[#F5D77A] text-[#09090D] text-xs font-black">
                  CLAIM
                </span>
              </button>
            </div>

            <p className="text-center text-[11px] text-[#7A7A86] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Virtual coins only — no real money involved.
            </p>
          </div>
        </div>
      )}

      {/* ==================== DEMO-TO-FULL FREE PROFILE MODAL ==================== */}
      {showUpgradeModal && currentUser.isGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[#13131A] border border-[#D4AF37]/45 p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => {
                setShowUpgradeModal(false);
                setUpgradeDismissedAt((currentUser.history || []).length + 2);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-[#1C1C26] text-[#9E9EA8] hover:text-white transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center mb-5">
              <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center mb-3 shadow-[0_0_24px_rgba(212,175,55,0.2)]">
                <Trophy className="w-7 h-7 text-[#F5D77A]" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA]">Save Your Progress</h3>
              <p className="text-xs text-[#A8A49A] mt-1.5 leading-relaxed">
                Upgrade from Demo Mode to a Free Profile to keep your history and unlock 500 fresh
                virtual coins:
              </p>
            </div>

            <div className="space-y-2 mb-5 text-xs text-[#E8E2D0]">
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#09090D] border border-[#242430]">
                <CheckCircle2 className="w-4 h-4 text-[#F5D77A] shrink-0" />
                <span>500 fresh free virtual coins</span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#09090D] border border-[#242430]">
                <CheckCircle2 className="w-4 h-4 text-[#F5D77A] shrink-0" />
                <span>Saved game history inside Profile</span>
              </div>
            </div>

            <form onSubmit={handleSignUp} className="space-y-2.5">
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your Name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-[#262632] text-sm text-[#F5F2EA] placeholder-[#5E5E6A] focus:outline-none focus:border-[#D4AF37]"
              />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email Address"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-[#262632] text-sm text-[#F5F2EA] placeholder-[#5E5E6A] focus:outline-none focus:border-[#D4AF37]"
              />
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Create Password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-[#262632] text-sm text-[#F5F2EA] placeholder-[#5E5E6A] focus:outline-none focus:border-[#D4AF37]"
              />

              {authError && (
                <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs text-center">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#A6781E] via-[#F5D77A] to-[#D4AF37] text-[#09090D] font-black text-sm hover:brightness-110 transition shadow-lg"
              >
                Create Free Profile
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}