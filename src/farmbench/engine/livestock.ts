export interface LivestockGroup {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  readonly feedReserveKg: number;
  readonly waterReserveL: number;
  readonly healthPct: number;
}

export interface LivestockUpdate {
  readonly feedKgPerHead: number;
  readonly waterLPerHead: number;
  readonly mortalityRate: number;
}

/** Advances a livestock group by one day. */
export function updateLivestock(
  group: LivestockGroup,
  update: LivestockUpdate,
): LivestockGroup {
  const feedNeeded = group.head * update.feedKgPerHead;
  const waterNeeded = group.head * update.waterLPerHead;
  const feedReserveKg = Math.max(0, group.feedReserveKg - feedNeeded);
  const waterReserveL = Math.max(0, group.waterReserveL - waterNeeded);
  const starved = feedReserveKg === 0 || waterReserveL === 0;
  const mortality = starved
    ? Math.ceil(group.head * 0.05)
    : Math.floor(group.head * update.mortalityRate);
  const head = Math.max(0, group.head - mortality);
  const healthPct = starved
    ? Math.max(0, group.healthPct - 10)
    : Math.min(100, group.healthPct + 1);
  return { ...group, head, feedReserveKg, waterReserveL, healthPct };
}

/** Returns egg/milk production estimate for the group. */
export function productionEstimate(group: LivestockGroup): number {
  if (group.speciesId === 'layer') {
    return Math.round(group.head * 0.85);
  }
  if (group.speciesId === 'dairy_cow') {
    return Math.round(group.head * 25);
  }
  return 0;
}
