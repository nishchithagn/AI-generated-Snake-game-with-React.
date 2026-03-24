/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Music, Trophy, Activity, Cpu, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

interface Track {
  id: number;
  title: string;
  artist: string;
  url: string;
  color: string;
}

interface Point {
  x: number;
  y: number;
}

// --- Constants ---

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 };
const GAME_SPEED = 80;

const TRACKS: Track[] = [
  {
    id: 1,
    title: "SIGNAL_LOST",
    artist: "VOID_ENGINE",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    color: "cyan"
  },
  {
    id: 2,
    title: "DATA_CORRUPTION",
    artist: "NULL_POINTER",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    color: "pink"
  },
  {
    id: 3,
    title: "GHOST_IN_SHELL",
    artist: "RECURSION_ERROR",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    color: "purple"
  }
];

// --- Components ---

const SnakeGame: React.FC<{ onScoreChange: (score: number) => void }> = ({ onScoreChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [score, setScore] = useState(0);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameOver(false);
    setIsPaused(false);
    setScore(0);
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE,
      };

      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, generateFood]);

  useEffect(() => {
    onScoreChange(score);
  }, [score, onScoreChange]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction.y === 0) setDirection({ x: 0, y: -1 }); break;
        case 'ArrowDown': if (direction.y === 0) setDirection({ x: 0, y: 1 }); break;
        case 'ArrowLeft': if (direction.x === 0) setDirection({ x: -1, y: 0 }); break;
        case 'ArrowRight': if (direction.x === 0) setDirection({ x: 1, y: 0 }); break;
        case ' ': setIsPaused(p => !p); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  useEffect(() => {
    if (!isPaused && !isGameOver) {
      const interval = setInterval(moveSnake, GAME_SPEED);
      return () => clearInterval(interval);
    }
  }, [moveSnake, isPaused, isGameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    snake.forEach((segment, index) => {
      const isHead = index === 0;
      ctx.fillStyle = isHead ? '#00ffff' : '#ff00ff';
      ctx.fillRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2);
      
      if (isHead) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(segment.x * cellSize + 2, segment.y * cellSize + 2, cellSize - 4, cellSize - 4);
      }
    });

    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(food.x * cellSize + 4, food.y * cellSize + 4, cellSize - 8, cellSize - 8);

  }, [snake, food]);

  return (
    <div className="relative flex flex-col items-center">
      <div className="mb-6 flex gap-6 items-center justify-center font-mono">
        <div className="flex items-center gap-2">
          <Trophy className="text-pink-500 w-5 h-5" />
          <span className="text-2xl font-bold text-pink-500">DATA:{score}</span>
        </div>
        <div className="w-px h-6 bg-cyan-500/30" />
        <div className="flex items-center gap-2">
          <Activity className="text-cyan-400 w-4 h-4" />
          <span className="text-[10px] text-cyan-400/70 uppercase tracking-[0.2em]">CORE_PROCESS_ACTIVE</span>
        </div>
      </div>

      <div className="relative p-2 jarring-border bg-black">
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          className="block"
        />
        
        <AnimatePresence>
          {(isGameOver || isPaused) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm"
            >
              {isGameOver ? (
                <>
                  <h2 className="text-4xl font-mono text-pink-500 mb-6 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
                  <button
                    onClick={resetGame}
                    className="px-8 py-3 bg-pink-500 text-black font-mono hover:bg-cyan-400 transition-all duration-100 uppercase tracking-tighter"
                  >
                    REBOOT_SYSTEM
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-4xl font-mono text-cyan-400 mb-6 glitch-text" data-text="SYSTEM_HALTED">SYSTEM_HALTED</h2>
                  <button
                    onClick={() => setIsPaused(false)}
                    className="px-8 py-3 bg-cyan-400 text-black font-mono hover:bg-pink-500 transition-all duration-100 uppercase tracking-tighter"
                  >
                    RESUME_EXECUTION
                  </button>
                  <p className="mt-4 text-[10px] text-cyan-400/50 uppercase tracking-widest font-mono">INPUT_REQUIRED: ARROW_KEYS</p>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const MusicPlayer: React.FC = () => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);

  const currentTrack = TRACKS[currentTrackIndex];

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.play();
    }
  }, [currentTrackIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setProgress((audio.currentTime / audio.duration) * 100);
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', nextTrack);
    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('ended', nextTrack);
    };
  }, []);

  return (
    <div className="w-full max-w-md p-6 jarring-pink-border bg-black font-mono">
      <audio ref={audioRef} src={currentTrack.url} />
      
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 flex items-center justify-center bg-pink-500 text-black border-2 border-cyan-400">
          <Music className="w-8 h-8" />
        </div>
        <div className="flex-1 overflow-hidden">
          <h3 className="text-lg font-bold truncate text-cyan-400">{currentTrack.title}</h3>
          <p className="text-sm text-pink-500 uppercase tracking-wider">{currentTrack.artist}</p>
        </div>
      </div>

      <div className="relative h-4 w-full bg-cyan-950 border border-cyan-400 mb-6 overflow-hidden">
        <motion.div
          className="absolute top-0 left-0 h-full bg-pink-500"
          animate={{ width: `${progress}%` }}
          transition={{ type: 'spring', bounce: 0, duration: 0.1 }}
        />
      </div>

      <div className="flex items-center justify-between">
        <button onClick={prevTrack} className="p-2 text-cyan-400 hover:bg-pink-500 hover:text-black transition-colors">
          <SkipBack fill="currentColor" />
        </button>
        
        <button
          onClick={togglePlay}
          className="w-14 h-14 flex items-center justify-center bg-cyan-400 text-black border-2 border-pink-500 hover:scale-105 transition-transform"
        >
          {isPlaying ? <Pause fill="currentColor" /> : <Play fill="currentColor" className="ml-1" />}
        </button>

        <button onClick={nextTrack} className="p-2 text-cyan-400 hover:bg-pink-500 hover:text-black transition-colors">
          <SkipForward fill="currentColor" />
        </button>
      </div>
    </div>
  );
};

export default function App() {
  const [highScore, setHighScore] = useState(0);

  const handleScoreChange = (score: number) => {
    if (score > highScore) setHighScore(score);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 gap-12 relative font-sans">
      <div className="crt-overlay" />

      <motion.header 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="z-10 text-center"
      >
        <h1 className="text-7xl md:text-9xl font-mono font-bold tracking-[-0.1em] mb-2 italic leading-none glitch-text text-cyan-400" data-text="NEONSNAKE">
          NEONSNAKE
        </h1>
        <div className="flex items-center justify-center gap-4 font-mono">
          <span className="text-xs text-pink-500 uppercase tracking-[0.4em]">ARCHIVE_MAX: {highScore}</span>
        </div>
      </motion.header>

      <main className="z-10 flex flex-col lg:flex-row items-center justify-center gap-12 w-full max-w-6xl">
        <motion.div
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="order-2 lg:order-1"
        >
          <MusicPlayer />
        </motion.div>

        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="order-1 lg:order-2"
        >
          <SnakeGame onScoreChange={handleScoreChange} />
        </motion.div>

        <motion.div
          initial={{ x: 100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="order-3 hidden xl:flex flex-col gap-4 w-64 font-mono"
        >
          <div className="p-4 jarring-border bg-black">
            <h4 className="text-xs font-bold text-cyan-400 mb-2 uppercase tracking-widest flex items-center gap-2">
              <Cpu className="w-3 h-3" /> COMMAND_SET
            </h4>
            <ul className="text-[10px] text-pink-500 space-y-2 uppercase tracking-wider">
              <li className="flex justify-between"><span>MOVE_VEC</span> <span>ARROWS</span></li>
              <li className="flex justify-between"><span>HALT_PROC</span> <span>SPACE</span></li>
              <li className="flex justify-between"><span>AUDIO_INT</span> <span>UI_NODE</span></li>
            </ul>
          </div>
          <div className="p-4 jarring-pink-border bg-black">
            <h4 className="text-xs font-bold text-pink-500 mb-2 uppercase tracking-widest flex items-center gap-2">
              <AlertTriangle className="w-3 h-3" /> KERNEL_STATUS
            </h4>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-cyan-400 animate-ping" />
              <span className="text-[10px] text-cyan-400 uppercase tracking-widest">STABLE_LINK</span>
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="z-10 mt-8 text-[10px] text-cyan-400/30 uppercase tracking-[0.5em] font-mono">
        [REDACTED] // VOID_SYSTEMS_v2.4.0
      </footer>
    </div>
  );
}
