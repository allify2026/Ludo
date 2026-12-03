import { motion } from 'motion/react';
import { Bot, Play, Sparkles, Star, Trophy, User } from 'lucide-react';
import {
  PLAYER_META,
  type PlayerColor,
  type PlayerConfig,
  type SeatMode,
  type TokenCountMode,
} from '../game/ludoEngine';

interface SetupLobbyProps {
  players: PlayerConfig[];
  tokensPerPlayer: TokenCountMode;
  onUpdatePlayer: (color: PlayerColor, patch: Partial<PlayerConfig>) => void;
  onChangeTokenCount: (count: TokenCountMode) => void;
  onStartGame: () => void;
}

const SEAT_MODES: Array<{ value: SeatMode; label: string }> = [
  { value: 'human', label: 'Human' },
  { value: 'bot', label: 'Bot' },
  { value: 'off', label: 'Off' },
];

const FORMAT_OPTIONS: Array<{
  count: TokenCountMode;
  title: string;
  subtitle: string;
}> = [
  { count: 4, title: 'Classic', subtitle: '4 tokens each' },
  { count: 2, title: 'Quick Sprint', subtitle: '2 tokens each' },
  { count: 1, title: 'Blitz Race', subtitle: '1 token each' },
];

export function SetupLobby({
  players,
  tokensPerPlayer,
  onUpdatePlayer,
  onChangeTokenCount,
  onStartGame,
}: SetupLobbyProps) {
  const activePlayers = players.filter((p) => p.mode !== 'off');
  const canStart = activePlayers.length >= 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12"
    >
      <div className="rounded-[28px] bg-[#FFFDF8]/95 backdrop-blur-md border border-[#e5d5bc] shadow-[0_24px_64px_-16px_rgba(44,31,20,0.34)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Column: Player Seats */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10">
            <div className="mb-6">
              <p className="text-xs font-semibold text-amber-800 tracking-wide mb-1.5">
                Tabletop Party Edition
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#2c1f14] tracking-tight text-balance">
                Gather around the board
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#6b5744] leading-relaxed">
                Choose human friends or smart tabletop bots, pick your match length, and race your tokens across the finish line.
              </p>
            </div>

            <div className="space-y-3">
              {players.map((player) => {
                const meta = PLAYER_META[player.color];
                const isOff = player.mode === 'off';
                return (
                  <div
                    key={player.color}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border transition-colors ${
                      isOff
                        ? 'bg-[#f6efe2]/60 border-[#e7dac5] opacity-70'
                        : 'bg-white border-[#e5d5bc]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                        style={{ backgroundColor: meta.hex }}
                      >
                        {player.mode === 'bot' ? (
                          <Bot className="w-4 h-4" />
                        ) : (
                          <User className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <label htmlFor={`player-name-${player.color}`} className="sr-only">
                          {meta.label} player name
                        </label>
                        <input
                          id={`player-name-${player.color}`}
                          type="text"
                          value={player.name}
                          maxLength={14}
                          disabled={isOff}
                          onChange={(e) =>
                            onUpdatePlayer(player.color, { name: e.target.value })
                          }
                          className="w-full bg-transparent font-semibold text-sm sm:text-base text-[#2c1f14] focus:outline-none focus:underline disabled:text-[#8b7662]"
                        />
                        <div className="text-xs text-[#7a6450]">{meta.label}</div>
                      </div>
                    </div>

                    {/* Interactive Segmented Mode Selector */}
                    <div
                      role="group"
                      aria-label={`${meta.label} seat type`}
                      className="inline-flex items-center p-1 rounded-xl bg-[#f3eadb] shrink-0 self-start sm:self-auto"
                    >
                      {SEAT_MODES.map((opt) => {
                        const selected = player.mode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              onUpdatePlayer(player.color, { mode: opt.value })
                            }
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                              selected
                                ? 'bg-white text-[#2c1f14] shadow-sm'
                                : 'text-[#6b5744] hover:text-[#2c1f14]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Match Format, Highlights & Start CTA */}
          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 bg-[#faf3e6] border-t lg:border-t-0 lg:border-l border-[#e5d5bc] flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-bold text-[#2c1f14] mb-3">
                  Match Length
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  {FORMAT_OPTIONS.map((opt) => {
                    const active = tokensPerPlayer === opt.count;
                    return (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => onChangeTokenCount(opt.count)}
                        className={`p-3 rounded-xl text-left border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          active
                            ? 'bg-white border-[#c88a2e] shadow-sm'
                            : 'bg-[#f4e9d7]/70 border-transparent hover:bg-white/70'
                        }`}
                      >
                        <div className="font-semibold text-sm text-[#2c1f14] whitespace-nowrap">
                          {opt.title}
                        </div>
                        <div className="text-xs text-[#7a6450] mt-0.5 whitespace-nowrap">
                          {opt.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#e5d5bc] pt-5 space-y-3.5">
                <h2 className="font-display text-lg font-bold text-[#2c1f14]">
                  House Rules
                </h2>
                <div className="space-y-2.5 text-sm text-[#5c4837]">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                    <span>Roll a 6 to launch from your yard and earn a bonus turn.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Star className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                    <span>Star tiles and start squares shield tokens from capture.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Trophy className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
                    <span>Land an exact roll into the center crown to trigger the finish celebration.</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {!canStart && (
                <p className="text-xs font-medium text-red-700 text-center">
                  Select at least 2 active players to begin.
                </p>
              )}
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl font-display font-bold text-base text-white bg-[#c94a29] hover:bg-[#b23d1f] disabled:bg-stone-300 disabled:text-stone-500 shadow-[0_10px_24px_-6px_rgba(201,74,41,0.45)] transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-500"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Game ({activePlayers.length} Players)
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
