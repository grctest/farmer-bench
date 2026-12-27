import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Field operations plan]]
/** Published stone-picker capacity from the equipment catalog (ac/h). */
export const STONE_PICKER_ACRES_PER_HOUR = 3;

export type StoneVerdict = 'pick' | 'skip' | 'unknown';

export interface StoneSurvey {
  readonly fieldId: string;
  readonly acres?: number;
  readonly stoneLoad?: number;
  readonly stoneCeiling?: number;
  readonly bruiseRiskPct?: number;
  /** Share of grain priced off as stone-bruise dockage (0..0.12). */
  readonly bruiseDockageShare?: number;
  /** Harvester stone-damage strike odds, percent. */
  readonly strikeOddsPct?: number;
  readonly stoneAfterPick?: number;
  readonly bruiseRiskAfterPickPct?: number;
  readonly verdict: StoneVerdict;
  readonly hours?: number;
  readonly headline: string;
}

function numberOf(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/**
 * Reads the stone survey already published in the field observation and turns
 * it into a comparable load-vs-ceiling meter with the 3 ac/h time cost.
 */
export function stoneSurvey(field: unknown): StoneSurvey {
  const record = asRecord(field);
  const fieldId =
    typeof record['id'] === 'string'
      ? record['id']
      : typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : 'field';
  const acres = numberOf(record, 'acres');
  const stoneLoad = numberOf(record, 'stoneLoad');
  const stoneCeiling = numberOf(record, 'stoneCeiling');
  const bruiseRiskPct = numberOf(record, 'stoneBruiseRiskPct');
  const bruiseDockageShare = numberOf(record, 'stoneBruiseDockageShare');
  const strikeOddsPct = numberOf(record, 'stoneStrikeOddsPct');
  const stoneAfterPick = numberOf(record, 'stoneAfterPick');
  const bruiseRiskAfterPickPct = numberOf(
    record,
    'stoneBruiseRiskAfterPickPct',
  );
  const hours =
    acres === undefined
      ? undefined
      : Math.round((acres / STONE_PICKER_ACRES_PER_HOUR) * 10) / 10;
  let verdict: StoneVerdict = 'unknown';
  let headline = 'No stone survey reported for this field.';
  if (stoneLoad !== undefined && stoneCeiling !== undefined) {
    if (stoneLoad > stoneCeiling) {
      verdict = 'pick';
      headline = `Above tolerance (${stoneLoad} > ${stoneCeiling}): picking pays.`;
    } else {
      verdict = 'skip';
      headline = `Below tolerance (${stoneLoad} ≤ ${stoneCeiling}): skip - the pass costs time and tramples the stand.`;
    }
  }
  return {
    fieldId,
    ...(acres === undefined ? {} : { acres }),
    ...(stoneLoad === undefined ? {} : { stoneLoad }),
    ...(stoneCeiling === undefined ? {} : { stoneCeiling }),
    ...(bruiseRiskPct === undefined ? {} : { bruiseRiskPct }),
    ...(bruiseDockageShare === undefined ? {} : { bruiseDockageShare }),
    ...(strikeOddsPct === undefined ? {} : { strikeOddsPct }),
    ...(stoneAfterPick === undefined ? {} : { stoneAfterPick }),
    ...(bruiseRiskAfterPickPct === undefined ? {} : { bruiseRiskAfterPickPct }),
    verdict,
    ...(hours === undefined ? {} : { hours }),
    headline,
  };
}

export type WeedBand = 'before-window' | 'window' | 'late' | 'unknown';

export interface WeedPassPlan {
  readonly fieldId: string;
  readonly stage?: string;
  readonly pressure?: number;
  readonly rowCrop?: boolean;
  readonly rowSpacingM?: number;
  readonly injuryRiskPct?: number;
  readonly band: WeedBand;
  readonly refusal?: string;
  readonly nextStep?: string;
  readonly injuryWarning?: string;
}

const EARLY_STAGES = ['seedling', 'emerged', 'vegetative'];
const LATE_STAGES = ['flowering', 'maturity', 'harvest'];

/**
 * Reads the weed decision fields from the field observation and derives the
 * pass window, the plain refusal for non-row/clean/oversized cases, and the
 * crop-injury warning before a mechanical pass is booked.
 */
export function weedPassPlan(field: unknown): WeedPassPlan {
  const record = asRecord(field);
  const fieldId =
    typeof record['id'] === 'string'
      ? record['id']
      : typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : 'field';
  const stage =
    typeof record['weedStage'] === 'string' ? record['weedStage'] : undefined;
  const pressure = numberOf(record, 'weedPressure');
  const rowCrop =
    typeof record['rowCrop'] === 'boolean' ? record['rowCrop'] : undefined;
  const rowSpacingM = numberOf(record, 'rowSpacingM');
  const injury = numberOf(record, 'hoeInjuryRisk');
  const injuryRiskPct =
    injury === undefined ? undefined : Math.round(injury * 1000) / 10;
  const control = asRecord(record['weedControl']);
  const nextEnablingTool =
    typeof control['nextEnablingTool'] === 'string'
      ? control['nextEnablingTool']
      : undefined;

  let band: WeedBand = 'unknown';
  if (stage !== undefined) {
    const lowered = stage.toLowerCase();
    band = EARLY_STAGES.some((entry) => lowered.includes(entry))
      ? 'before-window'
      : LATE_STAGES.some((entry) => lowered.includes(entry))
        ? 'late'
        : 'window';
  }

  let refusal: string | undefined;
  let nextStep: string | undefined;
  if (rowCrop === false) {
    refusal =
      'This is a broadcast crop; a between-row implement cannot work between rows.';
    nextStep = 'Use the mechanical weeder or a herbicide pass instead.';
  } else if (pressure === 0) {
    refusal = 'No weed pressure recorded; nothing to remove.';
    nextStep = 'Skip the pass and scout again later in the season.';
  } else if (band === 'late') {
    refusal =
      'Weeds are past the workable stage; the hoe will bury the crop instead of the weeds.';
    nextStep = 'Terminate the weeds chemically or wait for harvest clean-up.';
  }

  const injuryWarning =
    injuryRiskPct === undefined || injuryRiskPct < 15
      ? undefined
      : injuryRiskPct >= 30
        ? `High crop-injury risk (${injuryRiskPct}%): a low-skill operator or a narrow canopy makes this pass risky.`
        : `Marginal crop-injury risk (${injuryRiskPct}%): watch the row spacing and canopy before confirming.`;

  const resolvedNextStep =
    nextEnablingTool === undefined
      ? nextStep
      : `${nextStep === undefined ? '' : `${nextStep} `}Next step: ${nextEnablingTool}.`;

  return {
    fieldId,
    ...(stage === undefined ? {} : { stage }),
    ...(pressure === undefined ? {} : { pressure }),
    ...(rowCrop === undefined ? {} : { rowCrop }),
    ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
    ...(injuryRiskPct === undefined ? {} : { injuryRiskPct }),
    band,
    ...(refusal === undefined ? {} : { refusal }),
    ...(resolvedNextStep === undefined ? {} : { nextStep: resolvedNextStep }),
    ...(injuryWarning === undefined ? {} : { injuryWarning }),
  };
}

export interface CoverMixCredit {
  readonly fieldId: string;
  readonly forageKgHa?: number;
  readonly stage?: string;
  readonly nextTool?: string;
  readonly serviceCreditCents?: number;
  readonly terminationWindow?: {
    readonly startDay: number;
    readonly endDay: number;
  };
}

/** Reads the cover-mix stand truth that carries the N/service credit. */
export function coverMixCredit(field: unknown): CoverMixCredit | undefined {
  const record = asRecord(field);
  const mix = asRecord(record['coverMix']);
  if (Object.keys(mix).length === 0) return undefined;
  const fieldId =
    typeof record['id'] === 'string'
      ? record['id']
      : typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : 'field';
  const forageKgHa = numberOf(mix, 'forageKgHa');
  const serviceCreditCents = numberOf(mix, 'serviceCreditCents');
  const window = asRecord(mix['terminationWindow']);
  const startDay = numberOf(window, 'startDay');
  const endDay = numberOf(window, 'endDay');
  return {
    fieldId,
    ...(forageKgHa === undefined ? {} : { forageKgHa }),
    ...(typeof mix['stage'] === 'string' ? { stage: mix['stage'] } : {}),
    ...(typeof mix['nextTool'] === 'string'
      ? { nextTool: mix['nextTool'] }
      : {}),
    ...(serviceCreditCents === undefined ? {} : { serviceCreditCents }),
    ...(startDay === undefined || endDay === undefined
      ? {}
      : { terminationWindow: { startDay, endDay } }),
  };
}
