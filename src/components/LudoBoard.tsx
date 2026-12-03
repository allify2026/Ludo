import { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Crown, Star } from 'lucide-react';
import {
  FINISH_PROGRESS,
  PLAYER_META,
  YARD_SLOT_COORDS,
  getHomeStretchColor,
  getStartSquareColor,
  getTokenBoardCoord,
  getTokenCellKey,
  isStarSafeSquare,
  type PlayerColor,
  type PlayerConfig,
  type TokenState,
} from '../game/ludoEngine';

export interface BoardBannerEvent {
  id: number;
  text: string;
  color: PlayerColor;
}

interface LudoBoardProps {
  players: PlayerConfig[];
  tokens: TokenState[];
  activeColor: PlayerColor;
  movableTokenIds: string[];
  hoppingTokenId: string | null;
  onSelectToken: (tokenId: string) => void;
  bannerEvent: BoardBannerEvent | null;
  finishPulseId: number;
}

const CELL_INDICES = Array.from({ length: 15 }, (_, i) => i);

function isInCornerYard(r: number, c: number): PlayerColor | null {
  if (r < 6 && c < 6) return 'red';
  if (r < 6 && c > 8) return 'green';
  if (r > 8 && c > 8) return 'yellow';
  if (r > 8 && c < 6) return 'blue';
  return null;
}

function isInCenterHome(r: number, c: number): boolean {
  return r >= 6 && r <= 8 && c >= 6 && c <= 8;
}

/**
 * Arrow direction pointing into each player's home stretch from the outer track.
 */
function getHomeEntryArrow(r: number, c: number): { color: PlayerColor; rotate: number } | null {
  if (r === 7 && c === 0) return { color: 'red', rotate: 0 };
  if (r === 0 && c === 7) return { color: 'green', rotate: 90 };
  if (r === 7 && c === 14) return { color: 'yellow', rotate: 180 };
  if (r === 14 && c === 7) return { color: 'blue', rotate: 270 };
  return null;
}

function getStackOffset(indexInCell: number, totalInCell: number): { dx: number; dy: number; scale: number } {
  if (totalInCell <= 1) return { dx: 0, dy: 0, scale: 1 };
  if (totalInCell === 2) {
    return indexInCell === 0
      ? { dx: -0.2, dy: -0.14, scale: 0.84 }
      : { dx: 0.2, dy: 0.14, scale: 0.84 };
  }
  if (totalInCell === 3) {
    const offsets = [
      { dx: -0.22, dy: -0.16, scale: 0.78 },
      { dx: 0.22, dy: -0.16, scale: 0.78 },
      { dx: 0, dy: 0.2, scale: 0.78 },
    ];
    return offsets[indexInCell % 3];
  }
  const offsets = [
    { dx: -0.21, dy: -0.2, scale: 0.74 },
    { dx: 0.21, dy: -0.2, scale: 0.74 },
    { dx: -0.21, dy: 0.2, scale: 0.74 },
    { dx: 0.21, dy: 0.2, scale: 0.74 },
  ];
  return offsets[indexInCell % 4];
}

export function LudoBoard({
  players,
  tokens,
  activeColor,
  movableTokenIds,
  hoppingTokenId,
  onSelectToken,
  bannerEvent,
  finishPulseId,
}: LudoBoardProps) {
  const movableSet = useMemo(() => new Set(movableTokenIds), [movableTokenIds]);

  const playerMap = useMemo(() => {
    const map = {} as Record<PlayerColor, PlayerConfig>;
    for (const p of players) map[p.color] = p;
    return map;
  }, [players]);

  // Group co-located tokens on outer track / home stretch for clean offsets
  const cellGroups = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const token of tokens) {
      const key = getTokenCellKey(token);
      if (!key) continue;
      const arr = groups.get(key) || [];
      arr.push(token.id);
      groups.set(key, arr);
    }
    return groups;
  }, [tokens]);

  const yards: Array<{ color: PlayerColor; top: string; left: string }> = [
    { color: 'red', top: '0%', left: '0%' },
    { color: 'green', top: '0%', left: '60%' },
    { color: 'yellow', top: '60%', left: '60%' },
    { color: 'blue', top: '60%', left: '0%' },
  ];

  return (
    <div className="relative w-full max-w-[660px] mx-auto select-none">
      {/* Handcrafted wooden board frame */}
      <div
        className="relative p-2.5 sm:p-3.5 rounded-[28px] shadow-[0_24px_60px_-14px_rgba(44,31,20,0.45)] border-[3px] border-[#6d4726]"
        style={{
          background: 'linear-gradient(145deg, #9c6a3c 0%, #7d5129 52%, #633e1d 100%)',
        }}
      >
        {/* Inner cream bevel */}
        <div className="relative w-full aspect-square rounded-[18px] overflow-hidden bg-[#FFFDF8] border-2 border-[#e5d5bc] shadow-inner">
          {/* 15x15 Track Grid */}
          <div className="absolute inset-0 grid grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))]">
            {CELL_INDICES.map((r) =>
              CELL_INDICES.map((c) => {
                const yardColor = isInCornerYard(r, c);
                const centerHome = isInCenterHome(r, c);
                if (yardColor || centerHome) {
                  return <div key={`${r}-${c}`} className="pointer-events-none" />;
                }

                const startColor = getStartSquareColor(r, c);
                const homeColor = getHomeStretchColor(r, c);
                const starSafe = isStarSafeSquare(r, c);
                const arrow = getHomeEntryArrow(r, c);

                let cellBg = '#FFFDF8';
                if (startColor) {
                  cellBg = PLAYER_META[startColor].hex;
                } else if (homeColor) {
                  cellBg = PLAYER_META[homeColor].lightHex;
                } else if (starSafe) {
                  cellBg = '#F6EFE2';
                }

                return (
                  <div
                    key={`${r}-${c}`}
                    className="relative flex items-center justify-center border-[0.5px] border-[#c4b093]"
                    style={{ backgroundColor: cellBg }}
                  >
                    {/* Start Square Star */}
                    {startColor && (
                      <Star
                        className="w-[54%] h-[54%] text-white/90 fill-white/30"
                        strokeWidth={2.2}
                      />
                    )}

                    {/* Safe Star Square */}
                    {starSafe && (
                      <Star
                        className="w-[54%] h-[54%] text-amber-600/80 fill-amber-200/70"
                        strokeWidth={2}
                      />
                    )}

                    {/* Home stretch directional dot */}
                    {homeColor && (
                      <span
                        className="w-2 h-2 rounded-full opacity-45"
                        style={{ backgroundColor: PLAYER_META[homeColor].hex }}
                      />
                    )}

                    {/* Entry arrow into colored home stretch */}
                    {arrow && (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-[56%] h-[56%]"
                        style={{
                          transform: `rotate(${arrow.rotate}deg)`,
                          color: PLAYER_META[arrow.color].hex,
                        }}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 12h14" />
                        <path d="m13 6 6 6-6 6" />
                      </svg>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Four 6x6 Corner Home Yards */}
          {yards.map(({ color, top, left }) => {
            const meta = PLAYER_META[color];
            const player = playerMap[color];
            const isActive = activeColor === color;
            const isOff = player?.mode === 'off';

            return (
              <div
                key={color}
                className="absolute w-[40%] h-[40%] p-[16.6667%] transition-opacity duration-300"
                style={{
                  top,
                  left,
                  backgroundColor: meta.hex,
                  opacity: isOff ? 0.35 : 1,
                }}
              >
                {/* Active player pulsing highlight frame inside corner yard */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    isActive
                      ? {
                          boxShadow: [
                            'inset 0 0 0 3px rgba(255,255,255,0.95)',
                            'inset 0 0 0 6px rgba(254,243,199,0.95)',
                            'inset 0 0 0 3px rgba(255,255,255,0.95)',
                          ],
                        }
                      : { boxShadow: 'inset 0 0 0 0px rgba(255,255,255,0)' }
                  }
                  transition={
                    isActive ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }
                  }
                  className="absolute inset-0 pointer-events-none"
                />

                {/* Inner cream courtyard split into 4 lined compartments (1 per button) */}
                <div className="w-full h-full rounded-[12px] bg-[#FFFDF8] shadow-inner border border-[#c4b093] relative overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#c4b093]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#c4b093]"
                  />
                </div>
              </div>
            );
          })}

          {/* Exact Yard Token Pedestals (aligned 1:1 with YARD_SLOT_COORDS in 0..15 space) */}
          {(['red', 'green', 'yellow', 'blue'] as PlayerColor[]).map((color) => {
            const meta = PLAYER_META[color];
            const isOff = playerMap[color]?.mode === 'off';
            return YARD_SLOT_COORDS[color].map(([r, c], idx) => (
              <div
                key={`pedestal-${color}-${idx}`}
                className="absolute pointer-events-none flex items-center justify-center"
                style={{
                  left: `${((c - 0.58) / 15) * 100}%`,
                  top: `${((r - 0.58) / 15) * 100}%`,
                  width: `${(1.16 / 15) * 100}%`,
                  height: `${(1.16 / 15) * 100}%`,
                  opacity: isOff ? 0.3 : 1,
                }}
              >
                <div
                  className="w-full h-full rounded-full border-2 shadow-inner"
                  style={{
                    backgroundColor: meta.surfaceHex,
                    borderColor: meta.ringHex,
                  }}
                />
              </div>
            ));
          })}

          {/* Center 3x3 Finish Home Triangle Medallion */}
          <div
            className="absolute overflow-hidden border border-[#bfa786]"
            style={{ top: '40%', left: '40%', width: '20%', height: '20%' }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full block">
              {/* Red Left Triangle */}
              <polygon points="0,0 50,50 0,100" fill={PLAYER_META.red.hex} />
              {/* Green Top Triangle */}
              <polygon points="0,0 100,0 50,50" fill={PLAYER_META.green.hex} />
              {/* Yellow Right Triangle */}
              <polygon points="100,0 100,100 50,50" fill={PLAYER_META.yellow.hex} />
              {/* Blue Bottom Triangle */}
              <polygon points="0,100 100,100 50,50" fill={PLAYER_META.blue.hex} />

              {/* Crisp crisp dividing diagonals */}
              <line x1="0" y1="0" x2="100" y2="100" stroke="#FFFDF8" strokeWidth="2" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="#FFFDF8" strokeWidth="2" />

              {/* Center golden crown medallion */}
              <circle
                cx="50"
                cy="50"
                r="17"
                fill="#FFFDF8"
                stroke="#D97706"
                strokeWidth="2.5"
              />
            </svg>

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Crown className="w-[24%] h-[24%] text-amber-600 fill-amber-300" strokeWidth={2.2} />
            </div>

            {/* Finish Line Arrival Radiant Pulse */}
            <AnimatePresence>
              {finishPulseId > 0 && (
                <motion.div
                  key={finishPulseId}
                  initial={{ scale: 0.4, opacity: 0.95 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-2 rounded-full border-4 border-amber-300 pointer-events-none"
                />
              )}
            </AnimatePresence>
          </div>

          {/* Animated Token Layer (GPU compositor-only transform positioning) */}
          <div className="absolute inset-0 pointer-events-none">
            {tokens.map((token) => {
              const meta = PLAYER_META[token.color];
              const [baseRow, baseCol] = getTokenBoardCoord(token);
              const cellKey = getTokenCellKey(token);
              const group = cellKey ? cellGroups.get(cellKey) || [token.id] : [token.id];
              const idxInGroup = group.indexOf(token.id);
              const stack =
                token.progress === FINISH_PROGRESS
                  ? { dx: 0, dy: 0, scale: 0.68 }
                  : getStackOffset(idxInGroup, group.length);

              const targetXPercent = (baseCol + stack.dx - 0.5) * 100;
              const targetYPercent = (baseRow + stack.dy - 0.5) * 100;

              const isMovable = movableSet.has(token.id);
              const isHopping = hoppingTokenId === token.id;
              const isFinished = token.progress === FINISH_PROGRESS;

              return (
                <motion.div
                  key={token.id}
                  initial={false}
                  animate={{
                    x: `${targetXPercent}%`,
                    y: `${targetYPercent}%`,
                    scale: isHopping ? stack.scale * 1.24 : stack.scale,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: isHopping ? 420 : 280,
                    damping: isHopping ? 22 : 24,
                    mass: 0.72,
                  }}
                  style={{
                    width: '6.666667%',
                    height: '6.666667%',
                    zIndex: isHopping ? 40 : isMovable ? 30 : isFinished ? 15 : 20,
                  }}
                  className="absolute top-0 left-0 flex items-center justify-center"
                >
                  <button
                    type="button"
                    disabled={!isMovable}
                    onClick={() => isMovable && onSelectToken(token.id)}
                    aria-label={`${meta.label} token ${token.index + 1}${isMovable ? ' — click to move' : ''}`}
                    className={`relative w-[125%] h-[125%] flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isMovable
                        ? 'pointer-events-auto cursor-pointer group'
                        : 'pointer-events-none'
                    }`}
                  >
                    {/* Movable pulsating golden halo */}
                    {isMovable && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-[2.5px] border-dashed animate-token-ring"
                        style={{
                          borderColor: meta.hex,
                          backgroundColor: `${meta.hex}24`,
                        }}
                      />
                    )}

                    {/* Sculpted Enamel Pawn SVG */}
                    <motion.div
                      animate={
                        isHopping
                          ? { y: [0, -11, 0] }
                          : isMovable
                            ? { y: [0, -3.5, 0] }
                            : { y: 0 }
                      }
                      transition={
                        isHopping
                          ? { duration: 0.16, ease: 'easeOut' }
                          : isMovable
                            ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' }
                            : { duration: 0.15 }
                      }
                      className={`relative w-[78%] h-[78%] transition-transform duration-150 ${
                        isMovable ? 'group-hover:scale-115' : ''
                      }`}
                    >
                      <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-[0_3px_3px_rgba(44,31,20,0.42)]">
                        {/* Outer crisp white ring */}
                        <circle cx="20" cy="20" r="17" fill="#FFFFFF" />
                        {/* Main pawn body */}
                        <circle cx="20" cy="20" r="14.2" fill={meta.hex} />
                        {/* Deep inner rim */}
                        <circle
                          cx="20"
                          cy="20"
                          r="10.2"
                          fill="none"
                          stroke={meta.deepHex}
                          strokeWidth="1.6"
                          strokeOpacity="0.45"
                        />
                        {/* Center bright bead */}
                        <circle cx="20" cy="20" r="6.5" fill="#FFFFFF" fillOpacity="0.92" />
                        <circle cx="20" cy="20" r="3.6" fill={meta.hex} />
                        {/* Specular highlight */}
                        <ellipse
                          cx="14.5"
                          cy="13.5"
                          rx="3.4"
                          ry="1.9"
                          transform="rotate(-35 14.5 13.5)"
                          fill="#FFFFFF"
                          fillOpacity="0.65"
                        />
                      </svg>
                    </motion.div>
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* Floating Non-Blocking Playful Event Callout */}
          <AnimatePresence>
            {bannerEvent && (
              <motion.div
                key={bannerEvent.id}
                initial={{ opacity: 0, y: 14, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.92 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none"
              >
                <div
                  className="px-5 py-2.5 rounded-2xl shadow-xl border-2 border-white text-white font-display font-bold text-base sm:text-lg tracking-tight whitespace-nowrap"
                  style={{ backgroundColor: PLAYER_META[bannerEvent.color].hex }}
                >
                  {bannerEvent.text}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
