export const CACHE_TTL = {
  BLOCK: 24 * 60 * 60 * 1000,
  TRANSACTION: 24 * 60 * 60 * 1000,
  ADDRESS: 60 * 1000,

  BLOCKS_BY_DAY: {
    RECENT: 60 * 1000,
    HISTORICAL: 24 * 60 * 60 * 1000,
  },
} as const;

export function getBlocksByDayTTL(timestamp: number): number {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  return timestamp >= today.getTime()
    ? CACHE_TTL.BLOCKS_BY_DAY.RECENT
    : CACHE_TTL.BLOCKS_BY_DAY.HISTORICAL;
}
