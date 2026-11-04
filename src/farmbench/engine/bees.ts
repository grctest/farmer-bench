export interface ColonyState {
  readonly id: string;
  readonly healthPct: number;
  readonly population: number;
  readonly honeyKg: number;
  readonly miteLevel: number;
}

export interface BeeUpdate {
  readonly nectarFlow: number;
  readonly miteGrowth: number;
  readonly mortalityRate: number;
}

/** Advances a colony by one day. */
export function updateColony(
  colony: ColonyState,
  update: BeeUpdate,
): ColonyState {
  const population = Math.max(
    0,
    Math.round(colony.population * (1 - update.mortalityRate)),
  );
  const honeyKg = colony.honeyKg + update.nectarFlow * (population / 10000);
  const miteLevel = Math.min(
    1,
    colony.miteLevel + update.miteGrowth * (1 - colony.healthPct / 100),
  );
  const healthPct =
    miteLevel > 0.5
      ? Math.max(0, colony.healthPct - 5)
      : Math.min(100, colony.healthPct + 1);
  return { ...colony, population, honeyKg, miteLevel, healthPct };
}

/** Returns pollination contribution score. */
export function pollinationContribution(colony: ColonyState): number {
  return colony.healthPct * colony.population;
}
