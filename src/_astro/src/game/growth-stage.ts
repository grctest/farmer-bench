// @lat: [[operator-dashboard#Web client#Game logic#Growth stage bands]]
/**
 * Reads a crop stage string into a coarse growth band. The engine owns the
 * exact phenology; this only maps its words onto a bar a player can read, and
 * an unrecognised stage stays unbounded rather than being guessed.
 */
export type GrowthBand =
  | 'seeded'
  | 'emerged'
  | 'growing'
  | 'flowering'
  | 'maturing'
  | 'ready';

interface BandDef {
  readonly band: GrowthBand;
  readonly label: string;
  readonly progress: number;
  readonly pattern: RegExp;
}

/** Most advanced first: a stage that says both "flowering" and "V6" is flowering. */
const BANDS: readonly BandDef[] = [
  {
    band: 'ready',
    label: 'Ready to harvest',
    progress: 100,
    pattern: /(matur|ready to (harvest|cut)|harvest|ripe)/i,
  },
  {
    band: 'maturing',
    label: 'Maturing',
    progress: 88,
    pattern: /(grain fill|dough|ripening|senescen|pod fill|bulk)/i,
  },
  {
    band: 'flowering',
    label: 'Flowering',
    progress: 72,
    pattern: /(flower|bloom|tassel|heading|silking|pollinat)/i,
  },
  {
    band: 'growing',
    label: 'Growing',
    progress: 52,
    pattern: /(vegetat|jointing|tillering|stem|leaf|\bv\d+\b|canopy)/i,
  },
  {
    band: 'emerged',
    label: 'Emerged',
    progress: 30,
    pattern: /(emerg|seedling|stand)/i,
  },
  {
    band: 'seeded',
    label: 'Seeded',
    progress: 12,
    pattern: /(planted|sown|seed)/i,
  },
];

export function growthBand(stage: string | undefined): GrowthBand | undefined {
  if (stage === undefined) return undefined;
  return BANDS.find((entry) => entry.pattern.test(stage))?.band;
}

export function growthProgress(band: GrowthBand): number {
  return BANDS.find((entry) => entry.band === band)?.progress ?? 0;
}

export function growthLabel(band: GrowthBand): string {
  return BANDS.find((entry) => entry.band === band)?.label ?? '';
}

const BAR_CLASSES: Readonly<Record<GrowthBand, string>> = {
  seeded: 'bg-muted-foreground',
  emerged: 'bg-chart-3',
  growing: 'bg-chart-1',
  flowering: 'bg-chart-2',
  maturing: 'bg-chart-4',
  ready: 'bg-success',
};

export function growthBarClass(band: GrowthBand): string {
  return BAR_CLASSES[band];
}
