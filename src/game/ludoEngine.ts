export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';
export type SeatMode = 'human' | 'bot' | 'off';
export type TokenCountMode = 1 | 2 | 4;

export interface PlayerConfig {
  color: PlayerColor;
  name: string;
  mode: SeatMode;
}

export interface TokenState {
  id: string;
  color: PlayerColor;
  index: number; // 0..3
  /** -1 = home yard, 0..50 = outer track steps from start, 51..55 = home stretch, 56 = finished */
  progress: number;
}

export interface PlayerStats {
  captures: number;
  sixes: number;
  turns: number;
  finishedCount: number;
}

export interface PlayerVisualMeta {
  color: PlayerColor;
  label: string;
  defaultName: string;
  hex: string;
  deepHex: string;
  lightHex: string;
  surfaceHex: string;
  ringHex: string;
  textClass: string;
  bgClass: string;
  softBgClass: string;
  borderClass: string;
  buttonClass: string;
}

export const PLAYER_ORDER: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

export const PLAYER_META: Record<PlayerColor, PlayerVisualMeta> = {
  red: {
    color: 'red',
    label: 'Ruby Red',
    defaultName: 'Ruby',
    hex: '#DC2626',
    deepHex: '#991B1B',
    lightHex: '#FEE2E2',
    surfaceHex: '#FEF2F2',
    ringHex: '#FCA5A5',
    textClass: 'text-red-700',
    bgClass: 'bg-red-600',
    softBgClass: 'bg-red-50',
    borderClass: 'border-red-200',
    buttonClass: 'bg-red-600 hover:bg-red-700 text-white',
  },
  green: {
    color: 'green',
    label: 'Emerald Green',
    defaultName: 'Emerald',
    hex: '#059669',
    deepHex: '#065F46',
    lightHex: '#D1FAE5',
    surfaceHex: '#ECFDF5',
    ringHex: '#6EE7B7',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-600',
    softBgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  yellow: {
    color: 'yellow',
    label: 'Marigold Gold',
    defaultName: 'Marigold',
    hex: '#EA9808',
    deepHex: '#92400E',
    lightHex: '#FEF3C7',
    surfaceHex: '#FFFBEB',
    ringHex: '#FCD34D',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-500',
    softBgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    buttonClass: 'bg-amber-500 hover:bg-amber-600 text-amber-950',
  },
  blue: {
    color: 'blue',
    label: 'Cobalt Blue',
    defaultName: 'Cobalt',
    hex: '#2563EB',
    deepHex: '#1E40AF',
    lightHex: '#DBEAFE',
    surfaceHex: '#EFF6FF',
    ringHex: '#93C5FD',
    textClass: 'text-blue-700',
    bgClass: 'bg-blue-600',
    softBgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    buttonClass: 'bg-blue-600 hover:bg-blue-700 text-white',
  },
};

export const FINISH_PROGRESS = 56;
export const HOME_STRETCH_START = 51;

/**
 * 52-tile clockwise outer track in [row, col] (0..14).
 * Index 0 is Red's start tile (6, 1).
 */
export const OUTER_TRACK: ReadonlyArray<readonly [number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], // 0..4
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], // 5..10
  [0, 7], [0, 8], // 11..12
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], // 13..17 (13 = Green start)
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], // 18..23
  [7, 14], [8, 14], // 24..25
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], // 26..30 (26 = Yellow start)
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], // 31..36
  [14, 7], [14, 6], // 37..38
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], // 39..43 (39 = Blue start)
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], // 44..49
  [7, 0], [6, 0], // 50..51
];

export const START_TRACK_INDEX: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_TRACK_INDICES = new Set<number>([8, 21, 34, 47]);

export const HOME_STRETCH_COORDS: Record<PlayerColor, ReadonlyArray<readonly [number, number]>> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

/**
 * Exact [row, col] positions in 0..15 continuous board units for yard token pedestals.
 */
export const YARD_SLOT_COORDS: Record<PlayerColor, ReadonlyArray<readonly [number, number]>> = {
  red: [[2, 2], [2, 4], [4, 2], [4, 4]],
  green: [[2, 11], [2, 13], [4, 11], [4, 13]],
  yellow: [[11, 11], [11, 13], [13, 11], [13, 13]],
  blue: [[11, 2], [11, 4], [13, 2], [13, 4]],
};

/**
 * Exact [row, col] positions in 0..15 continuous board units inside each center finish triangle.
 */
export const FINISH_POCKET_COORDS: Record<PlayerColor, ReadonlyArray<readonly [number, number]>> = {
  red: [[7.0, 6.42], [8.0, 6.42], [7.5, 6.86], [7.5, 6.28]],
  green: [[6.42, 7.0], [6.42, 8.0], [6.86, 7.5], [6.28, 7.5]],
  yellow: [[7.0, 8.58], [8.0, 8.58], [7.5, 8.14], [7.5, 8.72]],
  blue: [[8.58, 7.0], [8.58, 8.0], [8.14, 7.5], [8.72, 7.5]],
};

/**
 * Converts a player's token progress (0..50) to global outer track index (0..51).
 */
export function getGlobalTrackIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress >= HOME_STRETCH_START) return null;
  return (START_TRACK_INDEX[color] + progress) % 52;
}

/**
 * Returns the continuous [row, col] position in 0..15 board coordinate space.
 */
export function getTokenBoardCoord(token: TokenState): readonly [number, number] {
  if (token.progress === -1) {
    return YARD_SLOT_COORDS[token.color][token.index];
  }
  if (token.progress === FINISH_PROGRESS) {
    return FINISH_POCKET_COORDS[token.color][token.index];
  }
  if (token.progress >= HOME_STRETCH_START) {
    const [r, c] = HOME_STRETCH_COORDS[token.color][token.progress - HOME_STRETCH_START];
    return [r + 0.5, c + 0.5];
  }
  const trackIdx = getGlobalTrackIndex(token.color, token.progress)!;
  const [r, c] = OUTER_TRACK[trackIdx];
  return [r + 0.5, c + 0.5];
}

/**
 * Returns a cell key for grouping co-located active tokens on track / home stretch.
 */
export function getTokenCellKey(token: TokenState): string | null {
  if (token.progress === -1 || token.progress === FINISH_PROGRESS) return null;
  const [r, c] = getTokenBoardCoord(token);
  return `${Math.floor(r)}-${Math.floor(c)}`;
}

/**
 * Creates the initial tokens for all active players.
 */
export function createInitialTokens(
  players: PlayerConfig[],
  tokensPerPlayer: TokenCountMode
): TokenState[] {
  const tokens: TokenState[] = [];
  for (const player of players) {
    if (player.mode === 'off') continue;
    for (let i = 0; i < tokensPerPlayer; i++) {
      tokens.push({
        id: `${player.color}-${i}`,
        color: player.color,
        index: i,
        progress: -1,
      });
    }
  }
  return tokens;
}

export function createInitialStats(players: PlayerConfig[]): Record<PlayerColor, PlayerStats> {
  const stats = {} as Record<PlayerColor, PlayerStats>;
  for (const color of PLAYER_ORDER) {
    stats[color] = { captures: 0, sixes: 0, turns: 0, finishedCount: 0 };
  }
  for (const p of players) {
    stats[p.color] = { captures: 0, sixes: 0, turns: 0, finishedCount: 0 };
  }
  return stats;
}

/**
 * Determines whether a specific token can legally move given a dice roll.
 */
export function canTokenMove(token: TokenState, dice: number): boolean {
  if (token.progress === FINISH_PROGRESS) return false;
  if (token.progress === -1) return dice === 6;
  return token.progress + dice <= FINISH_PROGRESS;
}

/**
 * Returns all movable token IDs for a player given the current dice value.
 */
export function getMovableTokenIds(
  tokens: TokenState[],
  color: PlayerColor,
  dice: number
): string[] {
  return tokens
    .filter((t) => t.color === color && canTokenMove(t, dice))
    .map((t) => t.id);
}

/**
 * Computes the destination progress for a legal move.
 */
export function getTargetProgress(currentProgress: number, dice: number): number {
  if (currentProgress === -1) return 0;
  return currentProgress + dice;
}

/**
 * Computes every step-by-step progress value to animate smoothly across tiles.
 */
export function getMoveProgressSteps(currentProgress: number, dice: number): number[] {
  if (currentProgress === -1) {
    return [0];
  }
  const steps: number[] = [];
  for (let s = 1; s <= dice; s++) {
    steps.push(currentProgress + s);
  }
  return steps;
}

/**
 * Finds opponent tokens that would be captured if `mover` lands on `targetProgress`.
 */
export function findCapturedTokens(
  tokens: TokenState[],
  moverColor: PlayerColor,
  targetProgress: number
): TokenState[] {
  const trackIdx = getGlobalTrackIndex(moverColor, targetProgress);
  if (trackIdx === null) return [];
  if (SAFE_TRACK_INDICES.has(trackIdx)) return [];

  return tokens.filter((t) => {
    if (t.color === moverColor) return false;
    const oppIdx = getGlobalTrackIndex(t.color, t.progress);
    return oppIdx === trackIdx;
  });
}

/**
 * Smart heuristic AI for bot players to choose the most strategic legal token.
 */
export function chooseBestBotMove(
  tokens: TokenState[],
  color: PlayerColor,
  dice: number
): string | null {
  const movableIds = getMovableTokenIds(tokens, color, dice);
  if (movableIds.length === 0) return null;
  if (movableIds.length === 1) return movableIds[0];

  let bestId = movableIds[0];
  let bestScore = -Infinity;

  for (const id of movableIds) {
    const token = tokens.find((t) => t.id === id)!;
    const targetProgress = getTargetProgress(token.progress, dice);
    let score = 0;

    // 1. Huge priority for crossing the finish line
    if (targetProgress === FINISH_PROGRESS) {
      score += 120;
    }

    // 2. High priority for capturing an opponent
    const captures = findCapturedTokens(tokens, color, targetProgress);
    if (captures.length > 0) {
      const victimProgress = Math.max(...captures.map((c) => c.progress));
      score += 95 + victimProgress * 0.6;
    }

    // 3. Entering the safe home stretch
    if (token.progress < HOME_STRETCH_START && targetProgress >= HOME_STRETCH_START) {
      score += 65;
    }

    // 4. Leaving home yard on a 6
    if (token.progress === -1 && dice === 6) {
      score += 55;
    }

    // 5. Landing on a safe tile
    const destTrackIdx = getGlobalTrackIndex(color, targetProgress);
    if (destTrackIdx !== null && SAFE_TRACK_INDICES.has(destTrackIdx)) {
      score += 38;
    }

    // 6. Leaving a safe tile when an enemy is close ahead or behind — small caution penalty
    const currTrackIdx = getGlobalTrackIndex(color, token.progress);
    if (currTrackIdx !== null && SAFE_TRACK_INDICES.has(currTrackIdx)) {
      score -= 10;
    }

    // 7. Escape danger if an opponent is 1..6 tiles behind current position
    if (currTrackIdx !== null && !SAFE_TRACK_INDICES.has(currTrackIdx)) {
      const inDanger = tokens.some((opp) => {
        if (opp.color === color) return false;
        const oppIdx = getGlobalTrackIndex(opp.color, opp.progress);
        if (oppIdx === null) return false;
        const dist = (currTrackIdx - oppIdx + 52) % 52;
        return dist >= 1 && dist <= 6;
      });
      if (inDanger) score += 32;
    }

    // 8. Avoid stepping right in front of an opponent on an unsafe tile
    if (destTrackIdx !== null && !SAFE_TRACK_INDICES.has(destTrackIdx)) {
      const destDanger = tokens.some((opp) => {
        if (opp.color === color) return false;
        const oppIdx = getGlobalTrackIndex(opp.color, opp.progress);
        if (oppIdx === null) return false;
        const dist = (destTrackIdx - oppIdx + 52) % 52;
        return dist >= 1 && dist <= 6;
      });
      if (destDanger) score -= 24;
    }

    // 9. Favor advancing furthest token slightly for momentum
    score += Math.max(0, token.progress) * 0.4;

    // Slight tiebreaker jitter so bots feel natural
    score += Math.random() * 2;

    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }

  return bestId;
}

/**
 * Helper to identify if a grid square (r, c) is a colored start square.
 */
export function getStartSquareColor(row: number, col: number): PlayerColor | null {
  if (row === 6 && col === 1) return 'red';
  if (row === 1 && col === 8) return 'green';
  if (row === 8 && col === 13) return 'yellow';
  if (row === 13 && col === 6) return 'blue';
  return null;
}

/**
 * Helper to identify if a grid square (r, c) is in a player's home stretch.
 */
export function getHomeStretchColor(row: number, col: number): PlayerColor | null {
  if (row === 7 && col >= 1 && col <= 5) return 'red';
  if (col === 7 && row >= 1 && row <= 5) return 'green';
  if (row === 7 && col >= 9 && col <= 13) return 'yellow';
  if (col === 7 && row >= 9 && row <= 13) return 'blue';
  return null;
}

/**
 * Helper to check if a grid square (r, c) is a star safe square (non-start).
 */
export function isStarSafeSquare(row: number, col: number): boolean {
  return (
    (row === 2 && col === 6) ||
    (row === 6 && col === 12) ||
    (row === 12 && col === 8) ||
    (row === 8 && col === 2)
  );
}
