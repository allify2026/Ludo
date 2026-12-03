import { useState } from 'react';
import { motion } from 'motion/react';
import { Crown, RotateCcw, Settings2, Trophy } from 'lucide-react';
import {
  PLAYER_META,
  type PlayerColor,
  type PlayerConfig,
  type PlayerStats,
  type TokenCountMode,
  type TokenState,
} from '../game/ludoEngine';

const VICTORY_TROPHY_IMAGE = '/src/assets/images/ludo_victory_trophy_1796274863234.jpg';

interface VictoryModalProps {
  winnerColor: PlayerColor;
  players: PlayerConfig[];
  tokens: TokenState[];
  stats: Record<PlayerColor, PlayerStats>;
  tokensPerPlayer: TokenCountMode;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

export function VictoryModal({
  winnerColor,
  players,
  tokens,
  stats,
  tokensPerPlayer,
  onPlayAgain,
  onReturnToLobby,
}: VictoryModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const winnerMeta = PLAYER_META[winnerColor];
  const winnerPlayer = players.find((p) => p.color === winnerColor);
  const winnerStats = stats[winnerColor];

  // Rank active players by finished tokens, then total distance traveled
  const activeStandings = players
    .filter((p) => p.mode !== 'off')
    .map((player) => {
      const playerTokens = tokens.filter((t) => t.color === player.color);
      const finished = playerTokens.filter((t) => t.progress === 56).length;
      const totalSteps = playerTokens.reduce(
        (acc, t) => acc + (t.progress >= 0 ? t.progress + 1 : 0),
        0
      );
      return {
        player,
        finished,
        totalSteps,
        stat: stats[player.color],
      };
    })
    .sort((a, b) => {
      if (a.player.color === winnerColor) return -1;
      if (b.player.color === winnerColor) return 1;
      if (b.finished !== a.finished) return b.finished - a.finished;
      return b.totalSteps - a.totalSteps;
    });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#2c1f14]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-heading"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.86, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 12 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="relative w-full max-w-lg rounded-3xl bg-[#FFFDF8] border border-[#e5d5bc] shadow-[0_28px_70px_-12px_rgba(44,31,20,0.45)] overflow-hidden"
      >
        {/* Top Celebratory Header Band */}
        <div
          className="relative pt-8 pb-6 px-6 text-center overflow-hidden"
          style={{
            background: `linear-gradient(180deg, ${winnerMeta.lightHex} 0%, #FFFDF8 100%)`,
          }}
        >
          {/* Animated radiating sunburst behind crest */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-16 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full opacity-35 animate-slow-spin pointer-events-none"
            style={{
              background: `conic-gradient(from 0deg, ${winnerMeta.hex}44 0deg 20deg, transparent 20deg 45deg, #F59E0B55 45deg 65deg, transparent 65deg 90deg, ${winnerMeta.hex}44 90deg 110deg, transparent 110deg 135deg, #F59E0B55 135deg 155deg, transparent 155deg 180deg, ${winnerMeta.hex}44 180deg 200deg, transparent 200deg 225deg, #F59E0B55 225deg 245deg, transparent 245deg 270deg, ${winnerMeta.hex}44 270deg 290deg, transparent 290deg 315deg, #F59E0B55 315deg 335deg, transparent 335deg 360deg)`,
            }}
          />

          {/* Victory Crest Medallion */}
          <motion.div
            initial={{ scale: 0.5, rotate: -14 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
            className="relative mx-auto w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-white shadow-lg bg-amber-50 flex items-center justify-center"
          >
            {!imgFailed ? (
              <img
                src={VICTORY_TROPHY_IMAGE}
                alt="Championship golden crown and wooden trophy"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-100 to-amber-200">
                <Trophy className="w-14 h-14 text-amber-700" strokeWidth={1.8} />
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.3 }}
            className="mt-4"
          >
            <p
              className="text-xs font-semibold tracking-wide mb-1"
              style={{ color: winnerMeta.deepHex }}
            >
              Finish Line Champion
            </p>
            <h2
              id="victory-heading"
              className="font-display text-3xl sm:text-4xl font-extrabold text-[#2c1f14] text-balance"
            >
              {winnerPlayer?.name ?? winnerMeta.label} Wins!
            </h2>
            <p className="mt-2 text-sm text-[#6b5744] font-mono-num">
              {winnerStats.turns} turns · {winnerStats.sixes} sixes · {winnerStats.captures}{' '}
              {winnerStats.captures === 1 ? 'capture' : 'captures'}
            </p>
          </motion.div>
        </div>

        {/* Final Standings List */}
        <div className="px-6 pb-6">
          <div className="border-t border-[#ece0cc] pt-4">
            <h3 className="text-xs font-semibold text-[#7a6450] mb-3">Final Standings</h3>
            <div className="space-y-2">
              {activeStandings.map((entry, idx) => {
                const meta = PLAYER_META[entry.player.color];
                const isWinner = idx === 0;
                return (
                  <div
                    key={entry.player.color}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      isWinner
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-[#faf4e8]/60 border-[#ece0cc]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num text-sm font-semibold text-[#7a6450] w-5 shrink-0">
                        #{idx + 1}
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white shadow-sm"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span className="font-semibold text-sm text-[#2c1f14] truncate">
                        {entry.player.name}
                      </span>
                      {isWinner && (
                        <Crown
                          className="w-4 h-4 text-amber-600 fill-amber-300 shrink-0"
                          aria-label="Winner"
                        />
                      )}
                    </div>
                    <div className="text-xs text-[#6b5744] font-mono-num whitespace-nowrap shrink-0">
                      {entry.finished}/{tokensPerPlayer} Home · {entry.stat.captures} Cap
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm text-white shadow-sm transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-500"
              style={{ backgroundColor: winnerMeta.hex }}
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onReturnToLobby}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm text-[#4a3728] bg-[#f3e8d6] hover:bg-[#e9dac0] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-500"
            >
              <Settings2 className="w-4 h-4" />
              Change Setup
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
