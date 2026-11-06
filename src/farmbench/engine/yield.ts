/** Calculates crop yield potential and realized harvest output from crop conditions. */
export interface YieldPotentialInputs {
  readonly catalogMaxYield: number;
  readonly soilClassMultiplier: number;
  readonly plantingFitness: number;
  readonly seedQuality: number;
  readonly populationFactor: number;
}

/** Computes yield potential before daily quality stresses. */
export function yieldPotential(inputs: YieldPotentialInputs): number {
  return (
    inputs.catalogMaxYield *
    inputs.soilClassMultiplier *
    inputs.plantingFitness *
    inputs.seedQuality *
    inputs.populationFactor
  );
}

/** Applies the accumulated daily quality product to yield potential. */
export function biologicalYield(
  potential: number,
  dailyQualityProduct: number,
): number {
  return potential * dailyQualityProduct;
}

/** Applies harvest efficiency and delay spoilage at harvest. */
export function harvestedYield(
  biological: number,
  harvestEfficiency: number,
  delaySpoilageFactor: number,
): number {
  return biological * harvestEfficiency * delaySpoilageFactor;
}
