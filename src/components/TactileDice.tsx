import { motion } from 'motion/react';
import { PLAYER_META, type PlayerColor } from '../game/ludoEngine';

interface TactileDiceProps {
  value: number;
  rolling: boolean;
  canRoll: boolean;
  activeColor: PlayerColor;
  onRoll: () => void;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export function TactileDice({
  value,
  rolling,
  canRoll,
  activeColor,
  onRoll,
}: TactileDiceProps) {
  const meta = PLAYER_META[activeColor];
  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];

  return (
    <div className="flex flex-col items-center gap-2.5">
      <motion.button
        type="button"
        onClick={onRoll}
        disabled={!canRoll}
        aria-label={canRoll ? `Roll dice for ${meta.label}` : `Dice showing ${value}`}
        animate={
          rolling
            ? {
                rotate: [0, -24, 18, -14, 12, 0],
                scale: [1, 1.12, 0.94, 1.09, 0.97, 1],
                y: [0, -10, 2, -6, 0],
              }
            : canRoll
              ? {
                  y: [0, -3, 0],
                  scale: 1,
                  rotate: 0,
                }
              : {
                  y: 0,
                  scale: 1,
                  rotate: 0,
                }
        }
        transition={
          rolling
            ? { duration: 0.42, ease: 'easeInOut' }
            : canRoll
              ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.2 }
        }
        whileHover={canRoll ? { scale: 1.06 } : undefined}
        whileTap={canRoll ? { scale: 0.94 } : undefined}
        className={`relative w-20 h-20 rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 transition-shadow select-none ${
          canRoll ? 'cursor-pointer' : 'cursor-default'
        }`}
        style={{
          background: 'linear-gradient(145deg, #fffdf8 0%, #f5ead6 100%)',
          boxShadow: canRoll
            ? `0 10px 24px -6px rgba(44, 31, 20, 0.28), 0 0 0 3px ${meta.hex}, inset 0 -4px 0 rgba(168, 139, 98, 0.45)`
            : '0 6px 14px -4px rgba(44, 31, 20, 0.18), 0 0 0 2px rgba(139, 108, 72, 0.25), inset 0 -4px 0 rgba(168, 139, 98, 0.4)',
        }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* Inner subtle beveled frame */}
          <rect
            x="9"
            y="9"
            width="82"
            height="82"
            rx="16"
            fill="none"
            stroke="rgba(180, 148, 105, 0.35)"
            strokeWidth="2"
          />
          {pips.map(([cx, cy], idx) => (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy + 1.5}
                r={value === 1 ? 11 : 8.5}
                fill="rgba(255,255,255,0.8)"
              />
              <circle
                cx={cx}
                cy={cy}
                r={value === 1 ? 10.5 : 8.2}
                fill={value === 6 || value === 1 ? meta.hex : '#2C1F14'}
              />
            </g>
          ))}
        </svg>
      </motion.button>

      <button
        type="button"
        onClick={onRoll}
        disabled={!canRoll}
        className={`w-full px-4 py-2.5 rounded-xl font-semibold text-sm transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-500 ${
          canRoll
            ? `${meta.buttonClass} shadow-sm active:scale-[0.98] cursor-pointer`
            : 'bg-stone-200/80 text-stone-500 cursor-not-allowed'
        }`}
      >
        {rolling ? 'Rolling...' : canRoll ? 'Roll Dice' : `Rolled ${value}`}
      </button>
    </div>
  );
}
