import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  FastForward,
  RotateCcw,
  Settings2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FINISH_PROGRESS,
  PLAYER_META,
  PLAYER_ORDER,
  chooseBestBotMove,
  createInitialStats,
  createInitialTokens,
  findCapturedTokens,
  getMovableTokenIds,
  getMoveProgressSteps,
  type PlayerColor,
  type PlayerConfig,
  type PlayerStats,
  type TokenCountMode,
  type TokenState,
} from './game/ludoEngine';
import { soundFX } from './game/sound';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { LudoBoard, type BoardBannerEvent } from './components/LudoBoard';
import { SetupLobby } from './components/SetupLobby';
import { TactileDice } from './components/TactileDice';
import { VictoryModal } from './components/VictoryModal';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type TurnPhase = 'WAITING_ROLL' | 'ROLLING' | 'SELECTING_TOKEN' | 'MOVING';

const TABLE_BACKDROP_IMAGE = '/src/assets/images/ludo_playful_backdrop_1796274863878.jpg';

const DEFAULT_PLAYERS: PlayerConfig[] = [
  { color: 'red', name: 'Ruby', mode: 'human' },
  { color: 'green', name: 'Emerald Bot', mode: 'bot' },
  { color: 'yellow', name: 'Marigold Bot', mode: 'bot' },
  { color: 'blue', name: 'Cobalt Bot', mode: 'bot' },
];

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [players, setPlayers] = useState<PlayerConfig[]>(DEFAULT_PLAYERS);
  const [tokensPerPlayer, setTokensPerPlayer] = useState<TokenCountMode>(4);

  // Active match state
  const [tokens, setTokens] = useState<TokenState[]>(() =>
    createInitialTokens(DEFAULT_PLAYERS, 4)
  );
  const [stats, setStats] = useState<Record<PlayerColor, PlayerStats>>(() =>
    createInitialStats(DEFAULT_PLAYERS)
  );
  const [activeColor, setActiveColor] = useState<PlayerColor>('red');
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('WAITING_ROLL');
  const [diceValue, setDiceValue] = useState<number>(6);
  const [consecutiveSixes, setConsecutiveSixes] = useState<number>(0);
  const [hoppingTokenId, setHoppingTokenId] = useState<string | null>(null);
  const [winnerColor, setWinnerColor] = useState<PlayerColor | null>(null);

  // UX & celebration controls
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [fastSpeed, setFastSpeed] = useState<boolean>(false);
  const [bannerEvent, setBannerEvent] = useState<BoardBannerEvent | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Roll the dice to begin!');
  const [confettiBurstCount, setConfettiBurstCount] = useState<number>(0);
  const [confettiAccent, setConfettiAccent] = useState<string | undefined>(undefined);
  const [finishPulseId, setFinishPulseId] = useState<number>(0);
  const [backdropFailed, setBackdropFailed] = useState<boolean>(false);

  // Session ref cleanly cancels any in-flight async animations or bot turns on reset
  const sessionRef = useRef<number>(0);
  const tokensRef = useRef<TokenState[]>(tokens);
  const bannerCounterRef = useRef<number>(0);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    tokensRef.current = tokens;
  }, [tokens]);

  useEffect(() => {
    soundFX.enabled = soundEnabled;
  }, [soundEnabled]);

  const activePlayerColors = useMemo(
    () => PLAYER_ORDER.filter((c) => players.find((p) => p.color === c)?.mode !== 'off'),
    [players]
  );

  const activePlayer = useMemo(
    () => players.find((p) => p.color === activeColor) ?? players[0],
    [players, activeColor]
  );

  const movableTokenIds = useMemo(() => {
    if (gameState !== 'PLAYING' || turnPhase !== 'SELECTING_TOKEN') return [];
    return getMovableTokenIds(tokens, activeColor, diceValue);
  }, [gameState, turnPhase, tokens, activeColor, diceValue]);

  const showBoardBanner = useCallback((text: string, color: PlayerColor, duration = 1250) => {
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerCounterRef.current += 1;
    const id = bannerCounterRef.current;
    setBannerEvent({ id, text, color });
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerEvent((curr) => (curr?.id === id ? null : curr));
    }, duration);
  }, []);

  const getNextActiveColor = useCallback(
    (current: PlayerColor): PlayerColor => {
      const idx = activePlayerColors.indexOf(current);
      if (idx === -1) return activePlayerColors[0] ?? 'red';
      return activePlayerColors[(idx + 1) % activePlayerColors.length];
    },
    [activePlayerColors]
  );

  const startFreshMatch = useCallback(
    (customPlayers?: PlayerConfig[], customTokenCount?: TokenCountMode) => {
      sessionRef.current += 1;
      const roster = customPlayers ?? players;
      const count = customTokenCount ?? tokensPerPlayer;
      const firstActive =
        PLAYER_ORDER.find((c) => roster.find((p) => p.color === c)?.mode !== 'off') ??
        'red';

      const freshTokens = createInitialTokens(roster, count);
      tokensRef.current = freshTokens;
      setTokens(freshTokens);
      setStats(createInitialStats(roster));
      setActiveColor(firstActive);
      setTurnPhase('WAITING_ROLL');
      setDiceValue(6);
      setConsecutiveSixes(0);
      setHoppingTokenId(null);
      setWinnerColor(null);
      setBannerEvent(null);
      const firstName = roster.find((p) => p.color === firstActive)?.name ?? 'Player';
      setStatusMessage(`${firstName}'s turn — roll the dice!`);
      setGameState('PLAYING');
    },
    [players, tokensPerPlayer]
  );

  const returnToLobby = useCallback(() => {
    sessionRef.current += 1;
    setHoppingTokenId(null);
    setWinnerColor(null);
    setBannerEvent(null);
    setGameState('TITLE_MENU');
  }, []);

  const executeTokenMove = useCallback(
    async (tokenId: string, rolled: number, moverColor: PlayerColor, sixStreak: number) => {
      const mySession = sessionRef.current;
      const currentTokens = tokensRef.current;
      const movingToken = currentTokens.find((t) => t.id === tokenId);
      if (!movingToken) return;

      setTurnPhase('MOVING');
      setHoppingTokenId(tokenId);

      const steps = getMoveProgressSteps(movingToken.progress, rolled);
      const startProgress = movingToken.progress;
      const hopDelay = fastSpeed ? 88 : 145;

      let workingTokens = [...currentTokens];

      for (let i = 0; i < steps.length; i++) {
        if (sessionRef.current !== mySession) return;
        const nextProgress = steps[i];
        workingTokens = workingTokens.map((t) =>
          t.id === tokenId ? { ...t, progress: nextProgress } : t
        );
        tokensRef.current = workingTokens;
        setTokens(workingTokens);

        if (startProgress === -1) {
          soundFX.playYardExit();
        } else {
          soundFX.playHop(i);
        }

        await sleep(hopDelay);
      }

      if (sessionRef.current !== mySession) return;
      setHoppingTokenId(null);

      const finalProgress = steps[steps.length - 1];
      const moverName = players.find((p) => p.color === moverColor)?.name ?? PLAYER_META[moverColor].label;

      // Check opponent captures
      const captured = findCapturedTokens(workingTokens, moverColor, finalProgress);
      if (captured.length > 0) {
        const capturedIds = new Set(captured.map((c) => c.id));
        workingTokens = workingTokens.map((t) =>
          capturedIds.has(t.id) ? { ...t, progress: -1 } : t
        );
        tokensRef.current = workingTokens;
        setTokens(workingTokens);
        setStats((prev) => ({
          ...prev,
          [moverColor]: {
            ...prev[moverColor],
            captures: prev[moverColor].captures + captured.length,
          },
        }));
        soundFX.playCapture();
        showBoardBanner('Captured! Bonus Roll', moverColor, 1300);
        setStatusMessage(`${moverName} captured an opponent and earned a bonus roll!`);
        await sleep(fastSpeed ? 260 : 420);
      }

      if (sessionRef.current !== mySession) return;

      // Check finish-line arrival
      const reachedFinish = finalProgress === FINISH_PROGRESS;
      if (reachedFinish) {
        setStats((prev) => ({
          ...prev,
          [moverColor]: {
            ...prev[moverColor],
            finishedCount: prev[moverColor].finishedCount + 1,
          },
        }));
        setFinishPulseId((n) => n + 1);
        setConfettiAccent(PLAYER_META[moverColor].hex);
        setConfettiBurstCount((n) => n + 1);
        soundFX.playFinishLine();
        showBoardBanner('Finish Line! +1 Home', moverColor, 1450);
        setStatusMessage(`${moverName} brought a token across the finish line!`);
        await sleep(fastSpeed ? 360 : 540);
      }

      if (sessionRef.current !== mySession) return;

      // Check match victory (all tokens of moverColor at FINISH_PROGRESS)
      const allFinished = workingTokens
        .filter((t) => t.color === moverColor)
        .every((t) => t.progress === FINISH_PROGRESS);

      if (allFinished) {
        setWinnerColor(moverColor);
        setGameState('GAME_OVER');
        soundFX.playVictoryFanfare();
        setStatusMessage(`${moverName} wins the game!`);
        return;
      }

      // Bonus roll for rolling 6, capturing an opponent, or finishing a token
      const earnedBonus = rolled === 6 || captured.length > 0 || reachedFinish;

      if (earnedBonus) {
        setConsecutiveSixes(rolled === 6 ? sixStreak : 0);
        if (captured.length === 0 && !reachedFinish) {
          setStatusMessage(`${moverName} rolled a 6 — bonus roll!`);
        }
        await sleep(fastSpeed ? 160 : 260);
        if (sessionRef.current !== mySession) return;
        setTurnPhase('WAITING_ROLL');
      } else {
        const nextColor = getNextActiveColor(moverColor);
        const nextName = players.find((p) => p.color === nextColor)?.name ?? PLAYER_META[nextColor].label;
        setConsecutiveSixes(0);
        await sleep(fastSpeed ? 140 : 240);
        if (sessionRef.current !== mySession) return;
        setActiveColor(nextColor);
        setTurnPhase('WAITING_ROLL');
        setStatusMessage(`${nextName}'s turn — roll the dice!`);
      }
    },
    [fastSpeed, getNextActiveColor, players, showBoardBanner]
  );

  const handleRollDice = useCallback(async () => {
    if (gameState !== 'PLAYING' || turnPhase !== 'WAITING_ROLL') return;

    const mySession = sessionRef.current;
    const rollerColor = activeColor;
    const roller = players.find((p) => p.color === rollerColor);
    const rollerName = roller?.name ?? PLAYER_META[rollerColor].label;

    setTurnPhase('ROLLING');
    setStatusMessage(`${rollerName} is rolling...`);
    soundFX.playDiceRoll();

    // Animated rapid dice face tumble
    const ticks = fastSpeed ? 5 : 7;
    for (let i = 0; i < ticks; i++) {
      if (sessionRef.current !== mySession) return;
      setDiceValue(Math.floor(Math.random() * 6) + 1);
      await sleep(fastSpeed ? 45 : 58);
    }

    if (sessionRef.current !== mySession) return;
    const finalRoll = Math.floor(Math.random() * 6) + 1;
    setDiceValue(finalRoll);

    if (finalRoll === 6) {
      soundFX.playSixRoll();
    }

    setStats((prev) => ({
      ...prev,
      [rollerColor]: {
        ...prev[rollerColor],
        turns: prev[rollerColor].turns + 1,
        sixes: prev[rollerColor].sixes + (finalRoll === 6 ? 1 : 0),
      },
    }));

    const nextSixStreak = finalRoll === 6 ? consecutiveSixes + 1 : 0;

    // Authentic rule: three consecutive 6s pass the turn
    if (nextSixStreak >= 3) {
      setConsecutiveSixes(0);
      soundFX.playTurnSkip();
      showBoardBanner('Three 6s · Turn Passed', rollerColor, 1150);
      setStatusMessage(`${rollerName} rolled three 6s in a row — turn passes!`);
      await sleep(fastSpeed ? 620 : 950);
      if (sessionRef.current !== mySession) return;
      const nextColor = getNextActiveColor(rollerColor);
      const nextName = players.find((p) => p.color === nextColor)?.name ?? PLAYER_META[nextColor].label;
      setActiveColor(nextColor);
      setTurnPhase('WAITING_ROLL');
      setStatusMessage(`${nextName}'s turn — roll the dice!`);
      return;
    }

    const movableIds = getMovableTokenIds(tokensRef.current, rollerColor, finalRoll);

    if (movableIds.length === 0) {
      setConsecutiveSixes(0);
      soundFX.playTurnSkip();
      showBoardBanner(`Rolled ${finalRoll} · No Moves`, rollerColor, 950);
      setStatusMessage(`${rollerName} rolled ${finalRoll} with no legal moves.`);
      await sleep(fastSpeed ? 560 : 840);
      if (sessionRef.current !== mySession) return;
      const nextColor = getNextActiveColor(rollerColor);
      const nextName = players.find((p) => p.color === nextColor)?.name ?? PLAYER_META[nextColor].label;
      setActiveColor(nextColor);
      setTurnPhase('WAITING_ROLL');
      setStatusMessage(`${nextName}'s turn — roll the dice!`);
      return;
    }

    setConsecutiveSixes(nextSixStreak);
    setTurnPhase('SELECTING_TOKEN');

    if (roller?.mode === 'bot') {
      setStatusMessage(`${rollerName} rolled ${finalRoll} — choosing a token...`);
      await sleep(fastSpeed ? 220 : 420);
      if (sessionRef.current !== mySession) return;
      const chosenId = chooseBestBotMove(tokensRef.current, rollerColor, finalRoll);
      if (chosenId) {
        executeTokenMove(chosenId, finalRoll, rollerColor, nextSixStreak);
      }
    } else {
      setStatusMessage(
        `${rollerName} rolled ${finalRoll} — select a highlighted token!`
      );
    }
  }, [
    activeColor,
    consecutiveSixes,
    executeTokenMove,
    fastSpeed,
    gameState,
    getNextActiveColor,
    players,
    showBoardBanner,
    turnPhase,
  ]);

  // Automatic bot roll trigger when it's a bot's turn
  useEffect(() => {
    if (gameState !== 'PLAYING' || turnPhase !== 'WAITING_ROLL') return;
    if (activePlayer?.mode !== 'bot') return;

    const timer = window.setTimeout(
      () => {
        handleRollDice();
      },
      fastSpeed ? 300 : 560
    );

    return () => window.clearTimeout(timer);
  }, [activePlayer?.mode, fastSpeed, gameState, handleRollDice, turnPhase]);

  // Keyboard shortcut: Space to roll dice for human turns
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        gameState === 'PLAYING' &&
        turnPhase === 'WAITING_ROLL' &&
        activePlayer?.mode === 'human'
      ) {
        e.preventDefault();
        handleRollDice();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePlayer?.mode, gameState, handleRollDice, turnPhase]);

  const handleHumanSelectToken = useCallback(
    (tokenId: string) => {
      if (gameState !== 'PLAYING' || turnPhase !== 'SELECTING_TOKEN') return;
      if (activePlayer?.mode !== 'human') return;
      if (!movableTokenIds.includes(tokenId)) return;
      executeTokenMove(tokenId, diceValue, activeColor, consecutiveSixes);
    },
    [
      activeColor,
      activePlayer?.mode,
      consecutiveSixes,
      diceValue,
      executeTokenMove,
      gameState,
      movableTokenIds,
      turnPhase,
    ]
  );

  const handleUpdatePlayer = useCallback(
    (color: PlayerColor, patch: Partial<PlayerConfig>) => {
      setPlayers((prev) =>
        prev.map((p) => (p.color === color ? { ...p, ...patch } : p))
      );
    },
    []
  );

  const activeMeta = PLAYER_META[activeColor];
  const canHumanRoll =
    gameState === 'PLAYING' &&
    turnPhase === 'WAITING_ROLL' &&
    activePlayer?.mode === 'human';

  return (
    <div className="relative min-h-screen w-full flex flex-col overflow-x-hidden">
      {/* Sunlit Handcrafted Parlor Tabletop Background with Graceful Fallback */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-[#efe3cd]">
        {!backdropFailed ? (
          <img
            src={TABLE_BACKDROP_IMAGE}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-center scale-[1.02]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, #f8ebd4 0%, #dfc499 58%, #b98f58 100%)',
            }}
          />
        )}
        {/* Warm readability scrim so board & parchment panels pop crisply */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#2c1f14]/25 via-[#2c1f14]/10 to-[#2c1f14]/35"
        />
      </div>

      {/* Confetti Celebration Canvas (Finish-Line Bursts + Grand Victory) */}
      <ConfettiCanvas
        burstTrigger={confettiBurstCount}
        burstAccentColor={confettiAccent}
        victoryActive={gameState === 'GAME_OVER'}
      />

      {/* Clean Single-Row Top Bar */}
      <header className="relative z-20 w-full bg-[#FFFDF8]/92 backdrop-blur-md border-b border-[#e5d5bc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={returnToLobby}
            className="font-display text-xl font-extrabold tracking-tight text-[#2c1f14] hover:text-[#c94a29] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md"
          >
            Ludo Royale
          </button>

          {/* Zone 2: Utility Toggles */}
          <div className="flex items-center gap-4 sm:gap-6 text-sm font-medium text-[#5c4837]">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex items-center gap-1.5 hover:text-[#2c1f14] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md px-1 py-1"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-stone-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={() => setFastSpeed((v) => !v)}
              aria-label={fastSpeed ? 'Switch to normal animation speed' : 'Switch to fast animation speed'}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md px-1 py-1 ${
                fastSpeed ? 'text-amber-800 font-semibold' : 'hover:text-[#2c1f14]'
              }`}
            >
              <FastForward className="w-4 h-4" />
              <span className="hidden sm:inline">{fastSpeed ? 'Fast Pace' : 'Normal Pace'}</span>
            </button>

            {gameState !== 'TITLE_MENU' && (
              <button
                type="button"
                onClick={returnToLobby}
                className="inline-flex items-center gap-1.5 hover:text-[#2c1f14] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md px-1 py-1"
              >
                <Settings2 className="w-4 h-4" />
                <span className="hidden sm:inline">Setup</span>
              </button>
            )}
          </div>

          {/* Zone 3: Primary Action */}
          <div className="shrink-0">
            {gameState === 'TITLE_MENU' ? (
              <button
                type="button"
                disabled={activePlayerColors.length < 2}
                onClick={() => startFreshMatch()}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#c94a29] hover:bg-[#b23d1f] disabled:bg-stone-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                Start Game
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startFreshMatch()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#2c1f14] bg-[#f3e8d6] hover:bg-[#e8d7bc] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {gameState === 'TITLE_MENU' ? (
            <SetupLobby
              key="lobby"
              players={players}
              tokensPerPlayer={tokensPerPlayer}
              onUpdatePlayer={handleUpdatePlayer}
              onChangeTokenCount={setTokensPerPlayer}
              onStartGame={() => startFreshMatch()}
            />
          ) : (
            <motion.div
              key="playing-stage"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-5 sm:py-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Centerpiece Interactive Ludo Board */}
                <div className="lg:col-span-8 flex flex-col items-center">
                  <LudoBoard
                    players={players}
                    tokens={tokens}
                    activeColor={activeColor}
                    movableTokenIds={movableTokenIds}
                    hoppingTokenId={hoppingTokenId}
                    onSelectToken={handleHumanSelectToken}
                    bannerEvent={bannerEvent}
                    finishPulseId={finishPulseId}
                  />
                </div>

                {/* Right Tactical Tabletop Panel: Smooth Turn Spotlight, Dice & Standings */}
                <aside className="lg:col-span-4 w-full max-w-[660px] lg:max-w-none mx-auto flex flex-col gap-4">
                  {/* Active Turn & Tactile Dice Card */}
                  <motion.section
                    layout
                    aria-live="polite"
                    className="rounded-3xl bg-[#FFFDF8]/95 backdrop-blur-md border border-[#e5d5bc] shadow-[0_18px_40px_-14px_rgba(44,31,20,0.28)] p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#ece0cc]">
                      <div className="flex items-center gap-3 min-w-0">
                        <motion.div
                          key={activeColor}
                          initial={{ scale: 0.78, rotate: -10 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                          className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0"
                          style={{ backgroundColor: activeMeta.hex }}
                        >
                          {activePlayer?.mode === 'bot' ? (
                            <Bot className="w-5 h-5" />
                          ) : (
                            <User className="w-5 h-5" />
                          )}
                        </motion.div>
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#7a6450]">
                            Current Turn · {activePlayer?.mode === 'bot' ? 'Bot' : 'Human'}
                          </div>
                          <motion.h2
                            key={`name-${activeColor}`}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className="font-display text-xl font-extrabold text-[#2c1f14] truncate"
                          >
                            {activePlayer?.name ?? activeMeta.label}
                          </motion.h2>
                        </div>
                      </div>
                      <span
                        className="text-xs font-semibold font-mono-num shrink-0"
                        style={{ color: activeMeta.deepHex }}
                      >
                        {stats[activeColor].finishedCount}/{tokensPerPlayer} Home
                      </span>
                    </div>

                    {/* Playful Dice Tray */}
                    <div className="py-5 flex flex-col items-center">
                      <TactileDice
                        value={diceValue}
                        rolling={turnPhase === 'ROLLING'}
                        canRoll={canHumanRoll}
                        activeColor={activeColor}
                        onRoll={handleRollDice}
                      />

                      <p className="mt-4 text-center text-sm font-medium text-[#4a3728] min-h-[2.5rem] flex items-center justify-center">
                        {statusMessage}
                      </p>

                      {canHumanRoll && (
                        <p className="mt-1 text-xs text-[#8a7560]">
                          Press Space or click the die to roll
                        </p>
                      )}
                    </div>
                  </motion.section>

                  {/* Player Roster & Progress Tracker */}
                  <section className="rounded-3xl bg-[#FFFDF8]/95 backdrop-blur-md border border-[#e5d5bc] shadow-[0_18px_40px_-14px_rgba(44,31,20,0.22)] p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display text-base font-bold text-[#2c1f14]">
                        Players
                      </h3>
                      <span className="text-xs text-[#7a6450] font-mono-num">
                        First to {tokensPerPlayer} home wins
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {activePlayerColors.map((color) => {
                        const player = players.find((p) => p.color === color)!;
                        const meta = PLAYER_META[color];
                        const isTurn = activeColor === color;
                        const playerTokens = tokens.filter((t) => t.color === color);
                        const homeCount = playerTokens.filter(
                          (t) => t.progress === FINISH_PROGRESS
                        ).length;
                        const playerStat = stats[color];

                        return (
                          <div
                            key={color}
                            className={`relative rounded-2xl p-3 border transition-colors ${
                              isTurn
                                ? 'bg-white border-[#c89a5b] shadow-sm'
                                : 'bg-[#faf4e8]/70 border-transparent'
                            }`}
                          >
                            {isTurn && (
                              <motion.div
                                layoutId="active-turn-outline"
                                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                                className="absolute inset-0 rounded-2xl pointer-events-none"
                                style={{
                                  boxShadow: `inset 0 0 0 2px ${meta.hex}`,
                                }}
                              />
                            )}

                            <div className="relative flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-white shadow-sm"
                                  style={{ backgroundColor: meta.hex }}
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-semibold text-sm text-[#2c1f14] truncate">
                                      {player.name}
                                    </span>
                                    {isTurn && (
                                      <span
                                        className="text-[11px] font-semibold whitespace-nowrap shrink-0"
                                        style={{ color: meta.deepHex }}
                                      >
                                        · Playing
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-[#7a6450] font-mono-num">
                                    {player.mode === 'bot' ? 'Bot' : 'Human'} ·{' '}
                                    {playerStat.captures} cap · {playerStat.sixes} sixes
                                  </div>
                                </div>
                              </div>

                              {/* Mini finish progress pips */}
                              <div
                                className="flex items-center gap-1 shrink-0"
                                aria-label={`${homeCount} of ${tokensPerPlayer} tokens home`}
                              >
                                {Array.from({ length: tokensPerPlayer }).map((_, idx) => {
                                  const done = idx < homeCount;
                                  return (
                                    <span
                                      key={idx}
                                      className="w-3.5 h-3.5 rounded-full border transition-transform duration-300"
                                      style={{
                                        backgroundColor: done ? meta.hex : '#efe6d5',
                                        borderColor: done ? meta.deepHex : '#d4c3aa',
                                        transform: done ? 'scale(1.08)' : 'scale(1)',
                                      }}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </aside>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Grand Winning Celebration Modal */}
      <AnimatePresence>
        {gameState === 'GAME_OVER' && winnerColor && (
          <VictoryModal
            winnerColor={winnerColor}
            players={players}
            tokens={tokens}
            stats={stats}
            tokensPerPlayer={tokensPerPlayer}
            onPlayAgain={() => startFreshMatch()}
            onReturnToLobby={returnToLobby}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
