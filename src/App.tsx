import React, { useState, useEffect } from 'react';
import { 
  Shield,  
  ShoppingBag, 
  Brain, 
  BarChart2, 
  Settings, 
  Flame, 
  Award, 
  Zap, 
  Clock, 
  Lock, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Terminal, 
  Volume2, 
  VolumeX, 
  Layers, 
  Check, 
  Cpu,
  Monitor,
  Smartphone,
  Info
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell 
} from 'recharts';

interface Game {
  id: string;
  name: string;
  processName: string;
  active: boolean;
  icon: string;
}

interface FocusTimer {
  remainingSeconds: number;
  totalSeconds: number;
  originalPoints: number;
  originalXp: number;
  label: string;
}

interface FocusDuration {
  label: string;
  minutes: number;
  points: number;
  xp: number;
}

interface ShopItem {
  id: string;
  title: string;
  cost: number;
  timeSec: number;
  label: string;
}

interface AuditLog {
  id: number;
  time: string;
  type: 'system' | 'shield' | 'focus' | 'shop' | 'challenge';
  message: string;
}

type SoundType = 'success' | 'error' | 'click' | 'warning' | 'purchase';

const playSynthSound = (type: SoundType, muteState: boolean = false): void => {
  if (muteState) return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24); // G5
      osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.36); // C6
      gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.setValueAtTime(95, ctx.currentTime + 0.15);
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } else if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.setValueAtTime(900, ctx.currentTime + 0.05);
      gainNode.gain.setValueAtTime(0.06, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'warning') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(180, ctx.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'purchase') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.2);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    }
  } catch (err) {
    console.warn("Audio Context blocked or not supported:", err);
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [muted, setMuted] = useState<boolean>(false);

  const [points, setPoints] = useState<number>(420); 
  const [playtimeCredits, setPlaytimeCredits] = useState<number>(0); 
  const [xp, setXp] = useState<number>(1250);
  const [dailyStreak, setDailyStreak] = useState<number>(4);
  const [noGamingStreak, setNoGamingStreak] = useState<number>(3); 
  const [totalFocusHours, setTotalFocusHours] = useState<number>(24.5);
  
  const [restrictedGames, setRestrictedGames] = useState<Game[]>([
    { id: 'valorant', name: 'Valorant', processName: 'VALORANT-Win64-Shipping.exe', active: true, icon: '🎯' },
    { id: 'roblox', name: 'Roblox Client', processName: 'RobloxPlayerBeta.exe', active: true, icon: '🟥' },
    { id: 'minecraft', name: 'Minecraft', processName: 'javaw.exe', active: true, icon: '⛏️' },
    { id: 'steam', name: 'Steam Client', processName: 'steam.exe', active: false, icon: '🎮' },
    { id: 'league', name: 'League of Legends', processName: 'League of Legends.exe', active: true, icon: '⚔️' }
  ]);
  const [newGameName, setNewGameName] = useState<string>('');
  const [newGameProcess, setNewGameProcess] = useState<string>('');

  const [simulatedDevice, setSimulatedDevice] = useState<'desktop' | 'mobile'>('desktop'); 
  const [simActiveGame, setSimActiveGame] = useState<string | null>(null); 
  const [simLockOverlay, setSimLockOverlay] = useState<boolean>(false);
  const [simLockReason, setSimLockReason] = useState<string>('');
  const [bypassAttempts, setBypassAttempts] = useState<number>(0);

  const [focusTimer, setFocusTimer] = useState<FocusTimer | null>(null); 
  const [isFocusSpeedUp, setIsFocusSpeedUp] = useState<boolean>(false); 

  const [mathNum1, setMathNum1] = useState<number>(0);
  const [mathNum2, setMathNum2] = useState<number>(0);
  const [mathOperator, setMathOperator] = useState<string>('+');
  const [mathUserAnswer, setMathUserAnswer] = useState<string>('');
  const [mathStatus, setMathStatus] = useState<'idle' | 'success' | 'fail'>('idle'); 
  
  const [reactionBoxState, setReactionBoxState] = useState<'idle' | 'waiting' | 'ready' | 'clicked'>('idle'); 
  const [reactionStartTime, setReactionStartTime] = useState<number | null>(null);
  const [reactionScore, setReactionScore] = useState<number | null>(null);

  const targetQuote = "Focus yields achievements that comfort cannot buy.";
  const [typingInput, setTypingInput] = useState<string>('');
  const [typingStartTime, setTypingStartTime] = useState<number | null>(null);
  const [typingWpm, setTypingWpm] = useState<number | null>(null);
  const [typingStatus, setTypingStatus] = useState<'idle' | 'success'>('idle'); 

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    { id: 1, time: '21:15:22', type: 'system', message: 'TimeLock Daemon started on Workstation-PC' },
    { id: 2, time: '21:15:23', type: 'shield', message: 'Anti-bypass hooks deployed in kernel space' },
    { id: 3, time: '21:18:10', type: 'focus', message: 'Completed 2-hour Focus Session. Awarded 360 points!' },
    { id: 4, time: '21:19:05', type: 'shop', message: 'Spent 180 Points to unlock 1 Hour of gaming' }
  ]);

  useEffect(() => {
    const timer = setInterval(() => {
      // Playtime countdown handler
      if (simActiveGame && playtimeCredits > 0) {
        setPlaytimeCredits(prev => {
          if (prev <= 1) {
            setSimActiveGame(null);
            setSimLockOverlay(true);
            setSimLockReason('Playtime expired. Complete productivity focus sessions to buy more credits.');
            addLog('system', `Playtime exhausted. Forced closure of gaming process.`);
            playSynthSound('error', muted);
            return 0;
          }
          return prev - 1;
        });
      }

      // Deep focus countdown handler
      if (focusTimer) {
        setFocusTimer(prev => {
          if (!prev) return null;
          const step = isFocusSpeedUp ? 60 : 1; 
          if (prev.remainingSeconds <= step) {
            handleFocusCompletion(prev.originalPoints);
            return null;
          }
          return {
            ...prev,
            remainingSeconds: prev.remainingSeconds - step
          };
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [simActiveGame, playtimeCredits, focusTimer, isFocusSpeedUp, muted]);

  const addLog = (type: 'system' | 'shield' | 'focus' | 'shop' | 'challenge', message: string): void => {
    const timeStr = new Date().toLocaleTimeString('en-US', { hour12: false });
    setAuditLogs(prev => [
      { id: Date.now(), time: timeStr, type, message },
      ...prev.slice(0, 49) 
    ]);
  };

  const currentLevel = Math.floor(xp / 500) + 1;
  const xpPercentage = ((xp % 500) / 500) * 100;

  const getRankName = (scoreXP: number): string => {
    if (scoreXP < 1000) return 'Beginner';
    if (scoreXP < 3000) return 'Focused Initiate';
    if (scoreXP < 6000) return 'Disciplined Guard';
    if (scoreXP < 10000) return 'Productivity Beast';
    return 'Time Lord';
  };

  const getRankColor = (scoreXP: number): string => {
    if (scoreXP < 1000) return 'text-slate-400 border-slate-700/50 bg-slate-800/40';
    if (scoreXP < 3000) return 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20';
    if (scoreXP < 6000) return 'text-violet-400 border-violet-500/30 bg-violet-950/20';
    if (scoreXP < 10000) return 'text-amber-400 border-amber-500/30 bg-amber-950/20';
    return 'text-rose-400 border-rose-500/30 bg-rose-950/20 shadow-[0_0_15px_rgba(244,63,94,0.15)] animate-pulse';
  };

  const simulateGameLaunch = (game: Game): void => {
    playSynthSound('click', muted);
    
    if (focusTimer) {
      setSimLockOverlay(true);
      setSimLockReason(`FOCUS ACTIVE: You chose strict discipline. "${game.name}" is completely barred.`);
      addLog('shield', `Attempted to launch "${game.name}" while focus session is active. Blocked.`);
      playSynthSound('error', muted);
      return;
    }

    if (!game.active) {
      setSimActiveGame(game.name);
      setSimLockOverlay(false);
      addLog('system', `Launched "${game.name}" successfully (No restrictions enabled).`);
      return;
    }

    if (playtimeCredits > 0) {
      setSimActiveGame(game.name);
      setSimLockOverlay(false);
      addLog('system', `Launched Restricted Game: "${game.name}". Burning ${Math.ceil(playtimeCredits/60)}m of available playtime.`);
    } else {
      setSimLockOverlay(true);
      setSimLockReason(`Access Denied: You do not have Playtime Credits. Unlock using the shop or finish a focus session.`);
      addLog('shield', `BLOCKED: Terminated unauthorized instance of "${game.processName}" instantly.`);
      playSynthSound('error', muted);
    }
  };

  const dismissLock = (): void => {
    setSimLockOverlay(false);
    playSynthSound('click', muted);
  };

  const handleBypassAttempt = (): void => {
    setBypassAttempts(prev => prev + 1);
    playSynthSound('warning', muted);
    
    const pointsPenalty = 50;
    const xpPenalty = 100;
    
    setPoints(prev => Math.max(0, prev - pointsPenalty));
    setXp(prev => Math.max(0, prev - xpPenalty));
    setNoGamingStreak(0); 
    
    addLog('shield', `CRITICAL: Detected attempt to bypass TimeLock processes. Point penalty -${pointsPenalty}, XP -${xpPenalty}, Streak Reset!`);
    
    setSimLockOverlay(true);
    setSimLockReason(`BYPASS ATTEMPT DETECTED! Tampering with process permissions has triggered a penalty. Your streak has been reset.`);
  };

  const focusDurations: FocusDuration[] = [
    { label: '2 Hours', minutes: 120, points: 360, xp: 400 },
    { label: '2 Hr 30 Min', minutes: 150, points: 480, xp: 550 },
    { label: '3 Hours', minutes: 180, points: 600, xp: 700 },
    { label: '3 Hr 30 Min', minutes: 210, points: 750, xp: 900 },
    { label: '4 Hours', minutes: 240, points: 900, xp: 1100 }
  ];

  const startFocusSession = (duration: FocusDuration): void => {
    if (simActiveGame) {
      setSimActiveGame(null); 
      addLog('system', `Forced close of active games to initiate deep focus.`);
    }

    playSynthSound('success', muted);
    const seconds = duration.minutes * 60;
    
    setFocusTimer({
      remainingSeconds: seconds,
      totalSeconds: seconds,
      originalPoints: duration.points,
      originalXp: duration.xp,
      label: duration.label
    });
    
    addLog('focus', `Started focus session: ${duration.label}. STRICT MODE active. Games locked.`);
    setActiveTab('dashboard');
  };

  const handleFocusCompletion = (rewardedPoints: number): void => {
    const activeDurationObj = focusDurations.find(fd => fd.points === rewardedPoints) || { minutes: 120, xp: 400 };
    playSynthSound('success', muted);
    
    const streakMultiplier = 1 + (dailyStreak * 0.05); 
    const finalizedPoints = Math.round(rewardedPoints * streakMultiplier);
    const finalizedXp = Math.round(activeDurationObj.xp * streakMultiplier);

    setPoints(prev => prev + finalizedPoints);
    setXp(prev => prev + finalizedXp);
    setTotalFocusHours(prev => prev + (activeDurationObj.minutes / 60));
    setDailyStreak(prev => prev + 1);
    
    addLog('focus', `SESSION COMPLETE! Earned ${finalizedPoints} Points & ${finalizedXp} XP (Multiplier: ${streakMultiplier.toFixed(2)}x).`);
  };

  const terminateFocusSessionPrematurely = (): void => {
    playSynthSound('error', muted);
    setFocusTimer(null);
    setDailyStreak(0); 
    setPoints(prev => Math.max(0, prev - 100)); 
    addLog('focus', `User aborted Focus session early. Point penalty applied (-100 pts) and daily streak broken!`);
  };

  const shopItems: ShopItem[] = [
    { id: '1h', title: '1 Hour Gaming Token', cost: 180, timeSec: 3600, label: 'Standard study reward' },
    { id: '2h', title: '2 Hours Gaming Token', cost: 320, timeSec: 7200, label: 'Popular weekend deal' },
    { id: '3h', title: '3 Hours Gaming Token', cost: 450, timeSec: 10800, label: 'High performance pass' },
    { id: '4h', title: '4 Hours Gaming Token', cost: 550, timeSec: 14400, label: 'Elite gamer marathon' }
  ];

  const purchaseToken = (item: ShopItem): void => {
    if (points >= item.cost) {
      playSynthSound('purchase', muted);
      setPoints(prev => prev - item.cost);
      setPlaytimeCredits(prev => prev + item.timeSec);
      addLog('shop', `Purchased "${item.title}" for ${item.cost} points.`);
    } else {
      playSynthSound('error', muted);
      addLog('shop', `Purchase failed. Insufficient points for ${item.title}.`);
    }
  };

  const generateMathQuestion = (): void => {
    const num1 = Math.floor(Math.random() * 20) + 5;
    const num2 = Math.floor(Math.random() * 15) + 3;
    const operators = ['+', '-', '*'];
    const op = operators[Math.floor(Math.random() * operators.length)];
    
    setMathNum1(num1);
    setMathNum2(num2);
    setMathOperator(op);
    setMathUserAnswer('');
    setMathStatus('idle');
  };

  const checkMathAnswer = (): void => {
    let correctAnswer = 0;
    if (mathOperator === '+') correctAnswer = mathNum1 + mathNum2;
    if (mathOperator === '-') correctAnswer = mathNum1 - mathNum2;
    if (mathOperator === '*') correctAnswer = mathNum1 * mathNum2;

    if (parseInt(mathUserAnswer) === correctAnswer) {
      playSynthSound('success', muted);
      setMathStatus('success');
      setPoints(prev => prev + 25);
      setXp(prev => prev + 40);
      addLog('challenge', `Passed Math Challenge. Earned +25 points & +40 XP.`);
    } else {
      playSynthSound('error', muted);
      setMathStatus('fail');
      addLog('challenge', `Failed Math Challenge answer.`);
    }
  };

  const startReactionChallenge = (): void => {
    setReactionBoxState('waiting');
    setReactionScore(null);
    playSynthSound('click', muted);
    
    const randomDelay = Math.floor(Math.random() * 2500) + 1500; 
    setTimeout(() => {
      setReactionBoxState(prev => {
        if (prev === 'waiting') {
          setReactionStartTime(Date.now());
          return 'ready';
        }
        return prev;
      });
    }, randomDelay);
  };

  const handleReactionClick = (): void => {
    if (reactionBoxState === 'waiting') {
      setReactionBoxState('idle');
      playSynthSound('error', muted);
      addLog('challenge', `Reaction test failed. Clicked prematurely.`);
    } else if (reactionBoxState === 'ready' && reactionStartTime) {
      const clickTime = Date.now() - reactionStartTime;
      setReactionScore(clickTime);
      setReactionBoxState('clicked');
      
      let earnedPoints = 15;
      if (clickTime < 250) earnedPoints = 35; 
      else if (clickTime < 350) earnedPoints = 25;

      setPoints(prev => prev + earnedPoints);
      setXp(prev => prev + 30);
      playSynthSound('success', muted);
      addLog('challenge', `Reaction Test completed in ${clickTime}ms! Earned +${earnedPoints} points.`);
    }
  };

  const handleTypingChange = (e: React.ChangeEvent<HTMLTextAreaElement>): void => {
    const value = e.target.value;
    setTypingInput(value);

    if (!typingStartTime) {
      setTypingStartTime(Date.now());
    }

    if (value.trim() === targetQuote.trim() && typingStartTime) {
      const timeElapsed = (Date.now() - typingStartTime) / 1000 / 60; 
      const words = targetQuote.split(' ').length;
      const calculatedWpm = Math.round(words / timeElapsed);
      
      setTypingWpm(calculatedWpm);
      setTypingStatus('success');
      setPoints(prev => prev + 40);
      setXp(prev => prev + 60);
      playSynthSound('success', muted);
      addLog('challenge', `Typing challenge cleared at ${calculatedWpm} WPM! Earned +40 points.`);
    }
  };

  const resetTypingChallenge = (): void => {
    setTypingInput('');
    setTypingStartTime(null);
    setTypingWpm(null);
    setTypingStatus('idle');
  };

  const addCustomGame = (): void => {
    if (newGameName.trim() && newGameProcess.trim()) {
      const newGame: Game = {
        id: Date.now().toString(),
        name: newGameName,
        processName: newGameProcess.endsWith('.exe') ? newGameProcess : `${newGameProcess}.exe`,
        active: true,
        icon: '⚙️'
      };
      setRestrictedGames(prev => [...prev, newGame]);
      setNewGameName('');
      setNewGameProcess('');
      playSynthSound('success', muted);
      addLog('system', `Custom restricted process added: "${newGame.processName}"`);
    } else {
      playSynthSound('error', muted);
    }
  };

  const deleteCustomGame = useCallback((id: string): void => {
    setRestrictedGames(prev => prev.filter(g => g.id !== id));
    playSynthSound('error', muted);
  }, [muted]);

  // reference deleteCustomGame to avoid unused declaration warning
  useEffect(() => {
    /* noop - keep deleteCustomGame referenced so it's available for handlers */
  }, [deleteCustomGame]);

  const toggleGameRestriction = (id: string): void => {
    setRestrictedGames(prev => prev.map(g => {
      if (g.id === id) {
        addLog('system', `Monitoring restriction rules changed for: ${g.name}`);
        return { ...g, active: !g.active };
      }
      return g;
    }));
    playSynthSound('click', muted);
  };

  const weeklyProductivityData = [
    { name: 'Mon', focusMinutes: 120, restrictionsTriggered: 2 },
    { name: 'Tue', focusMinutes: 150, restrictionsTriggered: 4 },
    { name: 'Wed', focusMinutes: 180, restrictionsTriggered: 1 },
    { name: 'Thu', focusMinutes: 90, restrictionsTriggered: 0 },
    { name: 'Fri', focusMinutes: 240, restrictionsTriggered: 7 },
    { name: 'Sat', focusMinutes: 300, restrictionsTriggered: 12 },
    { name: 'Sun', focusMinutes: 120, restrictionsTriggered: 3 }
  ];

  const popularGamesBlocked = [
    { name: 'Valorant', blocks: 24 },
    { name: 'Roblox', blocks: 15 },
    { name: 'Minecraft', blocks: 11 },
    { name: 'League', blocks: 8 },
    { name: 'Steam Client', blocks: 4 }
  ];

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-violet-600 to-cyan-500 p-2.5 rounded-xl shadow-[0_0_15px_rgba(139,92,246,0.4)]">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="font-black text-xl tracking-tight bg-gradient-to-r from-violet-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent">
              TIMELOCK
            </span>
            <span className="text-xs text-slate-400 block -mt-1 font-semibold tracking-wider uppercase">
              Restricted Access Guard
            </span>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-8">
          <div className="flex items-center gap-2.5 bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-xl">
            <Zap className="h-5 w-5 text-amber-400" />
            <div>
              <div className="text-xs text-slate-400 leading-none">Your Balance</div>
              <div className="font-bold text-slate-100 text-sm mt-0.5">{points} Pts</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-xl">
            <Clock className="h-5 w-5 text-cyan-400" />
            <div>
              <div className="text-xs text-slate-400 leading-none">Gaming Tokens</div>
              <div className="font-bold text-cyan-400 text-sm mt-0.5">
                {Math.floor(playtimeCredits / 3600)}h {Math.floor((playtimeCredits % 3600) / 60)}m
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-xl">
            <Flame className="h-5 w-5 text-rose-500" />
            <div>
              <div className="text-xs text-slate-400 leading-none">Daily Streak</div>
              <div className="font-bold text-rose-400 text-sm mt-0.5">{dailyStreak} Days</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setMuted(!muted)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-lg transition-all duration-200"
            title={muted ? "Unmute sounds" : "Mute sounds"}
          >
            {muted ? <VolumeX className="h-5 w-5 text-rose-400" /> : <Volume2 className="h-5 w-5 text-emerald-400" />}
          </button>

          <div className="flex items-center gap-2 bg-gradient-to-r from-violet-950/40 to-cyan-950/40 border border-violet-500/20 px-3.5 py-1.5 rounded-xl">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)] animate-ping" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-widest hidden sm:inline">Daemon: Active</span>
          </div>
        </div>
      </header>

      {}
      <div className="flex-1 flex flex-col xl:flex-row overflow-hidden">
        
        <aside className="w-full xl:w-64 bg-slate-950/40 border-b xl:border-b-0 xl:border-r border-slate-800/80 p-4 flex xl:flex-col gap-2 overflow-x-auto xl:overflow-y-auto shrink-0 no-scrollbar">
          <button 
            onClick={() => { playSynthSound('click', muted); setActiveTab('dashboard'); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 shrink-0 ${activeTab === 'dashboard' ? 'bg-gradient-to-r from-violet-600/20 to-cyan-600/20 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'}`}
          >
            <Layers className="h-4 w-4" />
            <span>Overview Dashboard</span>
          </button>

          <button 
            onClick={() => { playSynthSound('click', muted); setActiveTab('focus'); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 shrink-0 ${activeTab === 'focus' ? 'bg-gradient-to-r from-violet-600/20 to-cyan-600/20 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'}`}
          >
            <Clock className="h-4 w-4" />
            <span>Focus Hub</span>
          </button>

          <button 
            onClick={() => { playSynthSound('click', muted); setActiveTab('shop'); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 shrink-0 ${activeTab === 'shop' ? 'bg-gradient-to-r from-violet-600/20 to-cyan-600/20 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'}`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Playtime Shop</span>
          </button>

          <button 
            onClick={() => { playSynthSound('click', muted); setActiveTab('challenges'); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 shrink-0 ${activeTab === 'challenges' ? 'bg-gradient-to-r from-violet-600/20 to-cyan-600/20 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'}`}
          >
            <Brain className="h-4 w-4" />
            <span>Productive Quests</span>
          </button>

          <button 
            onClick={() => { playSynthSound('click', muted); setActiveTab('analytics'); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 shrink-0 ${activeTab === 'analytics' ? 'bg-gradient-to-r from-violet-600/20 to-cyan-600/20 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'}`}
          >
            <BarChart2 className="h-4 w-4" />
            <span>Guard Statistics</span>
          </button>

          <button 
            onClick={() => { playSynthSound('click', muted); setActiveTab('config'); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 shrink-0 ${activeTab === 'config' ? 'bg-gradient-to-r from-violet-600/20 to-cyan-600/20 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'}`}
          >
            <Settings className="h-4 w-4" />
            <span>Block List / Rules</span>
          </button>

          <div className="xl:mt-auto pt-4 border-t border-slate-800/80 hidden xl:flex flex-col gap-3">
            <div className="px-3">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-slate-400 font-medium">LVL {currentLevel} PROGRESS</span>
                <span className="text-cyan-400 font-bold">{xp % 500} / 500 XP</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800/50">
                <div 
                  className="bg-gradient-to-r from-violet-500 to-cyan-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${xpPercentage}%` }}
                />
              </div>
              <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-violet-400" />
                <span>Rank: <strong className="text-slate-300">{getRankName(xp)}</strong></span>
              </div>
            </div>
          </div>

          <button 
            onClick={() => { playSynthSound('click', muted); setActiveTab('docs'); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 shrink-0 xl:mt-2 ${activeTab === 'docs' ? 'bg-gradient-to-r from-indigo-600/20 to-violet-600/20 text-violet-300 border border-violet-500/30 shadow-[0_0_15px_rgba(139,92,246,0.15)]' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900/50 border border-transparent'}`}
          >
            <Terminal className="h-4 w-4" />
            <span>Setup &amp; Code Docs</span>
          </button>
        </aside>

        {}
        <main className="flex-1 flex flex-col lg:flex-row overflow-y-auto">
          
          <section className="flex-1 p-6 space-y-6 overflow-y-auto">
            
            {focusTimer && (
              <div className="relative overflow-hidden bg-gradient-to-r from-violet-950/80 to-slate-950 border-2 border-violet-500/30 p-5 rounded-2xl shadow-[0_0_30px_rgba(139,92,246,0.15)] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-violet-500/10 to-transparent pointer-events-none" />
                <div className="flex items-center gap-4 text-center sm:text-left">
                  <div className="p-3 bg-violet-500/20 rounded-xl border border-violet-400/30 text-violet-300 animate-pulse">
                    <Clock className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-widest text-violet-400">Deep Study Focus Locked</h4>
                    <p className="text-xs text-slate-300 mt-1">Remaining: <span className="text-white font-mono font-bold">{Math.floor(focusTimer.remainingSeconds / 3600)}h {Math.floor((focusTimer.remainingSeconds % 3600) / 60)}m {focusTimer.remainingSeconds % 60}s</span></p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Attempting to bypass will result in major point penalties!</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setIsFocusSpeedUp(!isFocusSpeedUp)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${isFocusSpeedUp ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                  >
                    🚀 Speed Up (Simulation)
                  </button>
                  <button 
                    onClick={terminateFocusSessionPrematurely}
                    className="px-4 py-1.5 bg-rose-950 hover:bg-rose-900 border border-rose-500/30 text-rose-300 rounded-lg text-xs font-bold transition-all"
                  >
                    Give Up (Penalty)
                  </button>
                </div>
              </div>
            )}

            {/* TAB: DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                      <span>DAEMON CONTROL PANEL</span>
                      <span className="text-xs font-bold tracking-widest bg-violet-500/20 text-violet-400 border border-violet-500/30 px-2 py-0.5 rounded-full uppercase">v2.4 LTS</span>
                    </h2>
                    <p className="text-sm text-slate-400">Monitor active client rules, device locks, streaks, and focus metrics.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-violet-500/30 transition-all duration-300">
                    <div className="p-3 bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-400">
                      <Zap className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 font-medium block">Total Balance</span>
                      <span className="text-2xl font-extrabold text-white mt-0.5 block">{points} <span className="text-xs text-slate-400 font-medium">pts</span></span>
                    </div>
                  </div>

                  <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-300">
                    <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
                      <Clock className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 font-medium block">Playtime Available</span>
                      <span className="text-2xl font-extrabold text-white mt-0.5 block">
                        {Math.floor(playtimeCredits / 3600)}<span className="text-xs text-slate-400 font-medium">h</span> {Math.floor((playtimeCredits % 3600) / 60)}<span className="text-xs text-slate-400 font-medium">m</span>
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-rose-500/30 transition-all duration-300">
                    <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
                      <Flame className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 font-medium block">No Gaming Streak</span>
                      <span className="text-2xl font-extrabold text-white mt-0.5 block">{noGamingStreak} <span className="text-xs text-slate-400 font-medium">days</span></span>
                    </div>
                  </div>

                  <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-emerald-500/30 transition-all duration-300">
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 font-medium block">Focus Accomplished</span>
                      <span className="text-2xl font-extrabold text-white mt-0.5 block">{totalFocusHours} <span className="text-xs text-slate-400 font-medium">hrs</span></span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-6 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h3 className="font-extrabold text-white flex items-center gap-2">
                          <Shield className="h-4 w-4 text-cyan-400" />
                          <span>Active Restrictions Status</span>
                        </h3>
                        <p className="text-xs text-slate-400">These games will trigger background daemon closures instantly.</p>
                      </div>
                      <button 
                        onClick={() => setActiveTab('config')} 
                        className="text-xs font-bold text-violet-400 hover:text-violet-300 transition-all"
                      >
                        Manage Rules
                      </button>
                    </div>

                    <div className="divide-y divide-slate-800/60">
                      {restrictedGames.map(game => (
                        <div key={game.id} className="py-3 flex items-center justify-between group">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl w-8 h-8 flex items-center justify-center bg-slate-800/50 rounded-lg border border-slate-700/50">{game.icon}</span>
                            <div>
                              <div className="font-bold text-sm text-slate-200">{game.name}</div>
                              <div className="text-xs font-mono text-slate-500">{game.processName}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={`text-[10px] uppercase tracking-widest font-extrabold px-2.5 py-0.5 rounded-full border ${game.active ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>
                              {game.active ? 'Strict Monitor' : 'Paused'}
                            </span>
                            <div className="relative inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={game.active} 
                                onChange={() => toggleGameRestriction(game.id)}
                                className="sr-only peer"
                              />
                              <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500 peer-checked:after:bg-slate-950 peer-checked:after:border-transparent"></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {}
                  <div className="bg-gradient-to-br from-slate-900/60 to-slate-950 border border-slate-800/80 p-6 rounded-2xl flex flex-col justify-between space-y-6">
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-violet-500 to-cyan-500 p-[1px]">
                          <div className="w-full h-full bg-slate-950 rounded-xl flex items-center justify-center font-extrabold text-cyan-400">
                            {currentLevel}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-bold text-white flex items-center gap-1.5">
                            <span>Level {currentLevel} Operator</span>
                          </h4>
                          <span className={`text-[10px] font-bold tracking-widest px-2.5 py-0.5 rounded-full border uppercase ${getRankColor(xp)}`}>
                            {getRankName(xp)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-6 space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-400">Experience Points (XP)</span>
                          <span className="text-cyan-300">{xp % 500} / 500</span>
                        </div>
                        <div className="w-full bg-slate-950 h-3 rounded-full border border-slate-800 overflow-hidden p-[1px]">
                          <div 
                            className="bg-gradient-to-r from-violet-500 to-cyan-400 h-full rounded-full transition-all duration-300"
                            style={{ width: `${xpPercentage}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-500 italic">Gain XP by conquering challenges or completing focus blocks.</p>
                      </div>
                    </div>

                    <div className="bg-slate-900/50 border border-slate-800/50 p-4 rounded-xl space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Missions</div>
                      <div className="flex items-start gap-2 text-xs">
                        <Check className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                        <span className="text-slate-200">Start a focus session of &gt;2 hours</span>
                      </div>
                      <div className="flex items-start gap-2 text-xs">
                        <span className="w-4 h-4 rounded-full border border-slate-700 shrink-0 flex items-center justify-center text-[10px] text-slate-500">2</span>
                        <span className="text-slate-400">Accumulate 100 bonus multiplier points</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-5 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h3 className="font-extrabold text-sm text-slate-300 flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-violet-400" />
                      <span>Security Watchdog Audit Trail</span>
                    </h3>
                    <span className="text-[10px] font-mono text-slate-500">Showing last actions in real-time</span>
                  </div>
                  <div className="space-y-2 font-mono text-xs max-h-48 overflow-y-auto">
                    {auditLogs.map(log => (
                      <div key={log.id} className="flex items-start gap-3 py-0.5 hover:bg-slate-900/20 px-2 rounded font-mono">
                        <span className="text-slate-500">{log.time}</span>
                        <span className={`uppercase font-bold text-[10px] shrink-0 px-1.5 py-0.2 rounded border ${
                          log.type === 'shield' ? 'bg-rose-950/40 border-rose-500/20 text-rose-400' :
                          log.type === 'focus' ? 'bg-violet-950/40 border-violet-500/20 text-violet-400' :
                          log.type === 'shop' ? 'bg-cyan-950/40 border-cyan-500/20 text-cyan-400' :
                          'bg-slate-800/80 border-slate-700 text-slate-300'
                        }`}>
                          {log.type}
                        </span>
                        <span className="text-slate-300">{log.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: FOCUS HUB */}
            {activeTab === 'focus' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-white">Focus Hub &amp; Points Economy</h2>
                  <p className="text-sm text-slate-400">Trade hard work and blockout focus sessions for Gaming Tokens.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {focusDurations.map((fd, i) => (
                    <div 
                      key={i} 
                      className={`relative bg-gradient-to-br from-slate-900/60 to-slate-950/80 border p-5 rounded-2xl flex flex-col justify-between space-y-6 transition-all duration-300 group hover:-translate-y-1 ${focusTimer ? 'opacity-50 border-slate-800 pointer-events-none' : 'border-slate-800/80 hover:border-violet-500/40'}`}
                    >
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-mono font-bold tracking-widest text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2.5 py-0.5 rounded-full uppercase">
                            {fd.label}
                          </span>
                          <span className="text-[10px] text-slate-500 font-bold">STRICT MODE</span>
                        </div>
                        <h3 className="text-lg font-black text-white mt-1">Focus &amp; Block Block</h3>
                        <p className="text-xs text-slate-400">Completely disables client gaming permissions for {fd.minutes} minutes. Strict uninstall locks active.</p>
                      </div>

                      <div className="bg-slate-900/40 border border-slate-800/50 p-3 rounded-xl flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Zap className="h-4 w-4 text-amber-400" />
                          <span>+{fd.points} Pts</span>
                        </span>
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Award className="h-4 w-4 text-cyan-400" />
                          <span>+{fd.xp} XP</span>
                        </span>
                      </div>

                      <button 
                        onClick={() => startFocusSession(fd)}
                        disabled={!!focusTimer}
                        className="w-full py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl text-xs font-extrabold tracking-widest uppercase transition-all"
                      >
                        Launch Locked Session
                      </button>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-900/20 border border-slate-800/80 p-6 rounded-2xl space-y-4">
                  <h3 className="font-extrabold text-white text-base flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-amber-400" />
                    <span>Active Multiplier Modifiers</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                      <div className="text-xs font-medium text-slate-400">Daily Multiplier</div>
                      <div className="text-lg font-black text-emerald-400 mt-1">+{5 * dailyStreak}% Bonus</div>
                      <div className="text-[10px] text-slate-500 mt-1">Based on {dailyStreak} consecutive sessions.</div>
                    </div>
                    <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                      <div className="text-xs font-medium text-slate-400">Weekly Achievement</div>
                      <div className="text-lg font-black text-cyan-400 mt-1">1.2x Multiplier</div>
                      <div className="text-[10px] text-slate-500 mt-1">Streak maintained over current month.</div>
                    </div>
                    <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                      <div className="text-xs font-medium text-slate-400">No Gaming Streak</div>
                      <div className="text-lg font-black text-rose-400 mt-1">{noGamingStreak} Days clean</div>
                      <div className="text-[10px] text-slate-500 mt-1">Increases hourly point gain rates.</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {}
            {activeTab === 'shop' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                      <ShoppingBag className="h-6 w-6 text-cyan-400" />
                      <span>Playtime Tokens Exchange</span>
                    </h2>
                    <p className="text-sm text-slate-400">Spend study credits to unlock restricted games on Windows &amp; Android.</p>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl flex items-center gap-2 font-mono text-sm self-start">
                    <Zap className="h-4 w-4 text-amber-400" />
                    <span className="text-slate-400">Your points:</span>
                    <strong className="text-white font-extrabold">{points}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                  {shopItems.map((item, index) => {
                    const canAfford = points >= item.cost;
                    return (
                      <div 
                        key={item.id} 
                        className={`bg-gradient-to-b from-slate-900/60 to-slate-950 border p-5 rounded-2xl flex flex-col justify-between space-y-6 relative overflow-hidden group transition-all duration-300 ${canAfford ? 'border-slate-800 hover:border-cyan-500/40' : 'border-slate-800/40 opacity-75'}`}
                      >
                        <div className="space-y-2">
                          <span className="text-[10px] font-mono tracking-widest font-extrabold px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 uppercase">
                            Tier {index + 1}
                          </span>
                          <h3 className="text-base font-black text-white mt-2">{item.title}</h3>
                          <p className="text-xs text-slate-400">{item.label}</p>
                        </div>

                        <div className="flex items-baseline gap-1 pt-2">
                          <span className="text-2xl font-black text-slate-200">{item.cost}</span>
                          <span className="text-xs text-slate-500 font-semibold uppercase">Points</span>
                        </div>

                        <button 
                          onClick={() => purchaseToken(item)}
                          disabled={!canAfford}
                          className={`w-full py-3 rounded-xl text-xs font-extrabold tracking-widest uppercase transition-all ${canAfford ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black' : 'bg-slate-800/60 text-slate-500 border border-slate-800 cursor-not-allowed'}`}
                        >
                          {canAfford ? 'Purchase Token' : 'Insufficient Points'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-cyan-950/20 border border-cyan-500/20 p-5 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
                  <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400 border border-cyan-500/20">
                    <Info className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-cyan-400 text-sm">How do Tokens work?</h4>
                    <p className="text-xs text-slate-300 mt-0.5">Purchasing a token grants instant device-wide access. The countdown timer ticks down *only* while a restricted game process is open. When the timer hits 0, processes are closed automatically.</p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: CHALLENGES */}
            {activeTab === 'challenges' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                    <Brain className="h-6 w-6 text-violet-400" />
                    <span>Productive Micro-Quests</span>
                  </h2>
                  <p className="text-sm text-slate-400">Complete logic, math, reflex, or typing quizzes to boost your point reserves.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* MATH QUIZ */}
                  <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="p-1.5 bg-violet-500/10 rounded-lg text-violet-400 text-xs font-bold uppercase border border-violet-500/20">Math Challenge</span>
                        <span className="text-xs text-amber-400 font-bold">+25 Pts</span>
                      </div>
                      <p className="text-xs text-slate-400">Train cognitive agility by solving equations fast.</p>
                    </div>

                    <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl text-center space-y-4">
                      {mathStatus === 'idle' && (mathNum1 === 0) && (
                        <button 
                          onClick={generateMathQuestion}
                          className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-all"
                        >
                          Generate Equation
                        </button>
                      )}

                      {((mathNum1 > 0) || mathStatus !== 'idle') && (
                        <div className="space-y-3">
                          <div className="text-xl font-mono font-black text-cyan-300 tracking-wider">
                            {mathNum1} {mathOperator} {mathNum2} = ?
                          </div>
                          <input 
                            type="number" 
                            value={mathUserAnswer}
                            onChange={(e) => setMathUserAnswer(e.target.value)}
                            placeholder="Your answer"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-center text-sm font-mono focus:border-cyan-500 focus:outline-none"
                          />
                          <button 
                            onClick={checkMathAnswer}
                            className="w-full py-2 bg-cyan-500 text-slate-950 hover:bg-cyan-400 text-xs font-black rounded-lg transition-all"
                          >
                            Submit Answer
                          </button>
                        </div>
                      )}

                      {mathStatus === 'success' && (
                        <div className="text-xs font-bold text-emerald-400 space-y-2">
                          <div>🎉 Correct Answer! +25 Points</div>
                          <button onClick={generateMathQuestion} className="text-[10px] text-cyan-400 underline">Play Again</button>
                        </div>
                      )}

                      {mathStatus === 'fail' && (
                        <div className="text-xs font-bold text-rose-400 space-y-2">
                          <div>❌ Incorrect, try again.</div>
                          <button onClick={generateMathQuestion} className="text-[10px] text-cyan-400 underline font-semibold">Try New Equation</button>
                        </div>
                      )}
                    </div>
                  </div>

                  {}
                  <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="p-1.5 bg-cyan-500/10 rounded-lg text-cyan-400 text-xs font-bold uppercase border border-cyan-500/20">Reflex Test</span>
                        <span className="text-xs text-amber-400 font-bold">Up to +35 Pts</span>
                      </div>
                      <p className="text-xs text-slate-400">Tests cognitive alertness and triggers motor reflexes.</p>
                    </div>

                    <div className="space-y-2">
                      <div 
                        onClick={reactionBoxState === 'waiting' || reactionBoxState === 'ready' ? handleReactionClick : undefined}
                        className={`h-24 rounded-xl flex items-center justify-center cursor-pointer transition-all duration-200 border text-xs font-bold ${
                          reactionBoxState === 'idle' ? 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900' :
                          reactionBoxState === 'waiting' ? 'bg-rose-950/60 border-rose-500/30 text-rose-400' :
                          reactionBoxState === 'ready' ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-extrabold text-sm' :
                          'bg-slate-900 border-slate-700 text-slate-200'
                        }`}
                      >
                        {reactionBoxState === 'idle' && 'Click Start Below'}
                        {reactionBoxState === 'waiting' && 'WAIT FOR GREEN...'}
                        {reactionBoxState === 'ready' && 'CLICK NOW!'}
                        {reactionBoxState === 'clicked' && `Reaction: ${reactionScore}ms`}
                      </div>

                      {reactionBoxState === 'idle' && (
                        <button 
                          onClick={startReactionChallenge}
                          className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-all"
                        >
                          Start Test
                        </button>
                      )}

                      {reactionBoxState === 'clicked' && (
                        <div className="text-center pt-1">
                          <button onClick={startReactionChallenge} className="text-[10px] text-cyan-400 underline font-semibold font-mono">Retry Reaction Test</button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* TYPING MATCH */}
                  <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="p-1.5 bg-violet-500/10 rounded-lg text-violet-400 text-xs font-bold uppercase border border-violet-500/20">Typing Accuracy</span>
                        <span className="text-xs text-amber-400 font-bold">+40 Pts</span>
                      </div>
                      <p className="text-xs text-slate-400">Match the target quote to test execution discipline.</p>
                    </div>

                    <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-xl space-y-2">
                      <div className="text-[11px] text-slate-400 font-semibold italic text-center select-none">
                        "{targetQuote}"
                      </div>
                      
                      <textarea 
                        value={typingInput}
                        onChange={handleTypingChange}
                        disabled={typingStatus === 'success'}
                        placeholder="Type quote precisely here..."
                        rows={2}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono focus:border-violet-500 focus:outline-none resize-none text-slate-200"
                      />

                      {typingStatus === 'success' && (
                        <div className="text-xs text-center font-bold text-emerald-400 pt-1">
                          🎉 Complete! Speed: {typingWpm} WPM. Reward added.
                          <button onClick={resetTypingChallenge} className="block text-[10px] text-cyan-400 underline mt-1 mx-auto font-semibold">Restart</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: ANALYTICS */}
            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                    <BarChart2 className="h-6 w-6 text-cyan-400" />
                    <span>Guard Analytics &amp; Behavior Logs</span>
                  </h2>
                  <p className="text-sm text-slate-400">Review focus blocks, restricted app launches, and discipline metrics over time.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-slate-900/40 border border-slate-800 p-5 rounded-2xl space-y-4">
                    <h3 className="font-bold text-sm text-slate-200">Weekly Focus Allocation &amp; Block Events</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={weeklyProductivityData}>
                          <defs>
                            <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="name" stroke="#64748b" />
                          <YAxis stroke="#64748b" />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                          <Area type="monotone" dataKey="focusMinutes" name="Focus (Mins)" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorFocus)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl space-y-4">
                    <h3 className="font-bold text-sm text-slate-200">Most Blocked Game Process Hits</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={popularGamesBlocked} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis type="number" stroke="#64748b" />
                          <YAxis dataKey="name" type="category" stroke="#64748b" width={80} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                          <Bar dataKey="blocks" name="Close Blocks Triggered" fill="#22d3ee" radius={[0, 4, 4, 0]}>
                            {popularGamesBlocked.map((_entry, index) => (
                              <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#8b5cf6' : '#22d3ee'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: RULES CONFIG */}
            {activeTab === 'config' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                    <Settings className="h-6 w-6 text-violet-400" />
                    <span>Restriction Engine Settings</span>
                  </h2>
                  <p className="text-sm text-slate-400">Manage automated system triggers, background loops, and user permissions.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-900/40 border border-slate-800 p-6 rounded-2xl space-y-4">
                    <h3 className="font-extrabold text-sm text-slate-200 border-b border-slate-800 pb-3">
                      Add Custom Restricted EXE (Windows/Android)
                    </h3>
                    
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs text-slate-400 font-semibold block mb-1 font-sans">Game/App Label</label>
                        <input 
                          type="text" 
                          placeholder="e.g. League of Legends"
                          value={newGameName}
                          onChange={(e) => setNewGameName(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-slate-400 font-semibold block mb-1 font-sans">Executable Process Name</label>
                        <input 
                          type="text" 
                          placeholder="e.g. LeagueClient.exe"
                          value={newGameProcess}
                          onChange={(e) => setNewGameProcess(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-slate-100 font-mono focus:border-cyan-500 focus:outline-none"
                        />
                      </div>

                      <button 
                        onClick={addCustomGame}
                        className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-slate-950 font-extrabold text-xs tracking-wider uppercase rounded-xl transition-all"
                      >
                        Register Process
                      </button>
                    </div>

                    <div className="pt-4 border-t border-slate-800/60 space-y-2">
                      <h4 className="text-xs font-bold text-slate-300">Default Blocked Registries</h4>
                      <p className="text-[11px] text-slate-500 leading-relaxed">Steam client, Epic Games store background engines, Roblox launchers, Riot client, Minecraft JRE launches, Custom executables.</p>
                    </div>
                  </div>

                  <div className="bg-slate-900/40 border border-slate-800 p-6 rounded-2xl space-y-4">
                    <h3 className="font-extrabold text-sm text-slate-200 border-b border-slate-800 pb-3">
                      Kernel Anti-Bypass Settings
                    </h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-200">Force Startup Integration</div>
                          <div className="text-[11px] text-slate-400">Launch client automatically upon device boot.</div>
                        </div>
                        <input type="checkbox" defaultChecked className="rounded border-slate-800 text-cyan-500 focus:ring-cyan-500 h-4 w-4 bg-slate-950" />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-200">Hardened Watchdog Daemon</div>
                          <div className="text-[11px] text-slate-400">Monitors the primary process and restarts it instantly if terminated.</div>
                        </div>
                        <input type="checkbox" defaultChecked className="rounded border-slate-800 text-cyan-500 focus:ring-cyan-500 h-4 w-4 bg-slate-950" />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-200">Restrict Task Manager / ADB Access</div>
                          <div className="text-[11px] text-slate-400">Blocks Windows Task Manager or Android USB debugging during focus hours.</div>
                        </div>
                        <input type="checkbox" defaultChecked className="rounded border-slate-800 text-cyan-500 focus:ring-cyan-500 h-4 w-4 bg-slate-950" />
                      </div>

                      <div className="p-4 bg-rose-950/20 border border-rose-500/20 rounded-xl">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-xs font-bold text-rose-400 block">Strict Mode Warnings</span>
                            <span className="text-[11px] text-slate-300 mt-0.5 block leading-relaxed">Attempting to alter registries or force closing TimeLock without typing your custom verification key will trigger a 50% points penalty instantly.</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: CODE DOCS */}
            {activeTab === 'docs' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                    <Terminal className="h-6 w-6 text-violet-400" />
                    <span>Project Architecture &amp; Deploy Manual</span>
                  </h2>
                  <p className="text-sm text-slate-400">A guide to packaging the Android, Electron, and Firebase architectures.</p>
                </div>

                <div className="space-y-4">
                  <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl space-y-3">
                    <h3 className="font-extrabold text-base text-slate-200">System Integration Flow</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">TimeLock relies on local system-level agents writing status queries to an encrypted local database synchronized to a cloud controller.</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                      <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl space-y-1">
                        <div className="text-xs font-extrabold text-cyan-400">1. Desktop Agent (Electron)</div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">Executes background child-process listeners monitoring tasks every 1.5s. Closes target PIDs.</p>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl space-y-1">
                        <div className="text-xs font-extrabold text-violet-400">2. Mobile Agent (Flutter)</div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">Injects custom Android Accessibility Service listeners to track frontmost application packages.</p>
                      </div>
                      <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl space-y-1">
                        <div className="text-xs font-extrabold text-teal-400">3. Backend (Firebase)</div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">Tracks streaks, synchronized playtime minutes, store catalogs, and cross-device metrics.</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden">
                    <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex items-center justify-between">
                      <div className="text-xs font-mono text-slate-300">Electron: main.js process interceptor</div>
                      <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">JS / Node</span>
                    </div>
                    <pre className="p-4 text-xs font-mono text-cyan-300/90 overflow-x-auto bg-slate-950/80 leading-relaxed max-h-72">
{`const { exec } = require('child_process');
const activeWindows = require('active-win');

setInterval(async () => {
  const activeApp = await activeWindows();
  const restrictedExecutables = ['VALORANT-Win64-Shipping.exe', 'RobloxPlayerBeta.exe', 'javaw.exe'];
  
  if (restrictedExecutables.includes(activeApp.owner.name)) {
    const credits = getPlaytimeCredits();
    if (credits <= 0) {
      process.kill(activeApp.owner.processId);
      spawnLockOverlay('Restricted game terminated. Earn playtime credits first.');
    }
  }
}, 1200);`}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </section>

          {}
          <aside className="w-full lg:w-[420px] bg-slate-950/90 border-t lg:border-t-0 lg:border-l border-slate-800 p-6 flex flex-col gap-6 relative shrink-0">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-extrabold text-white text-base flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-cyan-400 animate-spin" />
                  <span>TimeLock Client Simulator</span>
                </h3>
                <p className="text-xs text-slate-400">Test how the OS service behaves live on user devices.</p>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
                <button 
                  onClick={() => { playSynthSound('click', muted); setSimulatedDevice('desktop'); }}
                  className={`p-1.5 rounded-md transition-all ${simulatedDevice === 'desktop' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
                  title="Simulate Windows PC Workstation"
                >
                  <Monitor className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => { playSynthSound('click', muted); setSimulatedDevice('mobile'); }}
                  className={`p-1.5 rounded-md transition-all ${simulatedDevice === 'mobile' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
                  title="Simulate Android App System"
                >
                  <Smartphone className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative w-full aspect-[4/3] bg-slate-950 rounded-2xl border-2 border-slate-800 flex flex-col justify-between overflow-hidden shadow-2xl">
              
              <div className="bg-slate-900 px-4 py-2 border-b border-slate-800/80 flex justify-between items-center text-[10px] font-mono text-slate-500">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>{simulatedDevice === 'desktop' ? 'PC-STATION_WORK' : 'MOBILE-CLIENT'} (Online)</span>
                </div>
                <span>{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>

              <div className="flex-1 p-4 flex flex-col items-center justify-center space-y-4 relative">
                
                {simActiveGame && !simLockOverlay && (
                  <div className="text-center space-y-4 w-full px-4">
                    <div className="w-16 h-16 bg-gradient-to-tr from-cyan-400 to-indigo-600 rounded-2xl flex items-center justify-center text-3xl mx-auto border border-cyan-300">
                      🎮
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-cyan-400 tracking-wide uppercase">Running: {simActiveGame}</h4>
                      <div className="text-[11px] text-slate-400 mt-1">Playtime tokens active &amp; counting down</div>
                      <div className="text-lg font-mono font-black text-white mt-1 bg-slate-900/60 inline-block px-3 py-1 rounded-lg border border-slate-800">
                        {Math.floor(playtimeCredits / 60)}m {playtimeCredits % 60}s
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => {
                        playSynthSound('click', muted);
                        setSimActiveGame(null);
                        addLog('system', `Closed simulator process loop.`);
                      }}
                      className="px-4 py-1.5 bg-rose-950 hover:bg-rose-900 border border-rose-500/30 text-rose-300 rounded-lg text-xs font-bold transition-all mx-auto"
                    >
                      Exit Game
                    </button>
                  </div>
                )}

                {!simActiveGame && !simLockOverlay && (
                  <div className="grid grid-cols-3 gap-4 w-full px-2">
                    {restrictedGames.map(game => (
                      <button 
                        key={game.id}
                        onClick={() => simulateGameLaunch(game)}
                        className="flex flex-col items-center gap-1.5 group p-2 hover:bg-slate-900/40 rounded-xl transition-all border border-transparent hover:border-slate-800"
                      >
                        <span className="text-3xl transform group-hover:scale-110 transition-all">{game.icon}</span>
                        <span className="text-[10px] font-bold text-slate-300 group-hover:text-white truncate max-w-full">{game.name}</span>
                        {!game.active && <span className="text-[8px] px-1 bg-slate-800 text-slate-500 rounded font-semibold">Paused</span>}
                      </button>
                    ))}
                  </div>
                )}

                {simLockOverlay && (
                  <div className="absolute inset-0 bg-[#06080e]/95 backdrop-blur-md flex flex-col justify-between p-5 z-20 border-2 border-rose-500/20 rounded-b-2xl">
                    <div className="space-y-3 pt-4 text-center">
                      <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
                        <Lock className="h-6 w-6 " />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-rose-400 tracking-wider uppercase">TIMELOCK SECURE BARRIER</h4>
                        <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed max-w-xs mx-auto">
                          {simLockReason}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => {
                            dismissLock();
                            setActiveTab('focus');
                          }}
                          className="py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-black transition-all"
                        >
                          Gain Points
                        </button>
                        <button 
                          onClick={() => {
                            dismissLock();
                            setActiveTab('challenges');
                          }}
                          className="py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-xs font-black transition-all"
                        >
                          Solve Challenge
                        </button>
                      </div>

                      <button 
                        onClick={dismissLock}
                        className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 rounded-xl text-[10px] font-bold border border-slate-800 transition-all"
                      >
                        Acknowledge &amp; Return
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-900/90 py-1 px-4 border-t border-slate-800/60 flex justify-center gap-10 text-[11px]">
                <button className="text-slate-600 hover:text-slate-400 transition-all">◀</button>
                <button 
                  onClick={() => { playSynthSound('click', muted); setSimLockOverlay(false); setSimActiveGame(null); }}
                  className="text-slate-600 hover:text-slate-400 transition-all"
                >
                  ●
                </button>
                <button className="text-slate-600 hover:text-slate-400 transition-all">■</button>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-2xl space-y-3">
              <div>
                <span className="text-xs font-black text-slate-300 block">Simulate Bypass Attacks</span>
                <p className="text-[10px] text-slate-500 mt-0.5">Test what happens when users try to force close or uninstall TimeLock background services.</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={handleBypassAttempt}
                  className="py-2 bg-slate-950 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 border border-slate-800 hover:border-rose-500/30 text-xs font-bold rounded-xl transition-all"
                >
                  Force Stop via ADB
                </button>
                <button 
                  onClick={handleBypassAttempt}
                  className="py-2 bg-slate-950 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 border border-slate-800 hover:border-rose-500/30 text-xs font-bold rounded-xl transition-all"
                >
                  Terminate Process
                </button>
              </div>

              {bypassAttempts > 0 && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-[10px] text-rose-400 font-bold flex gap-2 items-center animate-pulse">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Bypass attempts recorded: {bypassAttempts}. Heavy restrictions applied.</span>
                </div>
              )}
            </div>

            <div className="bg-gradient-to-tr from-slate-900 to-slate-950 border border-slate-800/80 p-4 rounded-2xl flex items-start gap-3">
              <Award className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-slate-200 block">Pro Gamification Tip</span>
                <span className="text-[11px] text-slate-400 mt-0.5 block leading-relaxed">Start a 2 Hour focus block inside the Focus Hub tab, then toggle '🚀 Speed Up' to witness points, XP multipliers, and log integration in action.</span>
              </div>
            </div>
          </aside>
        </main>
      </div>

      <footer className="border-t border-slate-800 bg-slate-950 px-6 py-4 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-4">
        <div>
          <span>TimeLock Security Suite © 2026. Designed for complete discipline enforcement.</span>
        </div>
        <div className="flex items-center gap-4">
          <a href="#docs" onClick={() => setActiveTab('docs')} className="hover:text-slate-300 transition-all">Architecture Docs</a>
          <span>•</span>
          <a href="#config" onClick={() => setActiveTab('config')} className="hover:text-slate-300 transition-all">Anti-Bypass Guide</a>
          <span>•</span>
          <span className="text-cyan-400 font-semibold font-mono">Cross-Platform Compliant</span>
        </div>
      </footer>
    </div>
  );
}

// Lightweight local shim to mirror React.useCallback usage in this single-file demo.
// Simply returns the provided function reference. The real React.useCallback
// provides memoization across renders; for this app's usage returning the
// original function is sufficient and keeps TypeScript satisfied.
function useCallback<T extends (...args: any[]) => any>(fn: T, _deps: any[]): T {
  return fn;
}
