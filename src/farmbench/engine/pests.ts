/** Models pest pressure, crop risk, and the effects of pest-control actions. */
export interface PestPressure {
  readonly weeds: number;
  readonly insects: number;
  readonly disease: number;
}

export interface PestUpdate {
  readonly untreatedWeedGrowth: number;
  readonly untreatedInsectGrowth: number;
  readonly untreatedDiseaseGrowth: number;
  readonly herbicideEfficacy: number;
  readonly insecticideEfficacy: number;
  readonly fungicideEfficacy: number;
}

/** Advances pest pressure by one day, applying treatment efficacy. */
export function advancePestPressure(
  pressure: PestPressure,
  update: PestUpdate,
): PestPressure {
  const weeds = Math.max(
    0,
    Math.min(
      1,
      pressure.weeds +
        update.untreatedWeedGrowth * (1 - update.herbicideEfficacy),
    ),
  );
  const insects = Math.max(
    0,
    Math.min(
      1,
      pressure.insects +
        update.untreatedInsectGrowth * (1 - update.insecticideEfficacy),
    ),
  );
  const disease = Math.max(
    0,
    Math.min(
      1,
      pressure.disease +
        update.untreatedDiseaseGrowth * (1 - update.fungicideEfficacy),
    ),
  );
  return { weeds, insects, disease };
}

/** Converts pest pressure to a 0..1 quality factor. */
export function pestQuality(pressure: PestPressure): number {
  const maxPressure = Math.max(
    pressure.weeds,
    pressure.insects,
    pressure.disease,
  );
  return Math.max(0, 1 - maxPressure);
}
