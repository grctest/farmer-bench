import { groupBy, sort } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Pest plan]]
export type Scalar = string | number | boolean;
export type ScalarFields = Readonly<Record<string, Scalar>>;

function scalarFields(value: unknown): Record<string, Scalar> {
  const out: Record<string, Scalar> = {};
  for (const [key, entry] of Object.entries(asRecord(value))) {
    if (typeof entry === 'string' && entry.length > 0 && entry.length <= 120) {
      out[key] = entry;
    } else if (typeof entry === 'number' && Number.isFinite(entry)) {
      out[key] = entry;
    } else if (typeof entry === 'boolean') {
      out[key] = entry;
    }
  }
  return out;
}

function numberField(
  fields: ScalarFields,
  pattern: RegExp,
): number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (
      pattern.test(key) &&
      typeof value === 'number' &&
      Number.isFinite(value)
    ) {
      return value;
    }
  }
  return undefined;
}

function stringField(
  fields: ScalarFields,
  pattern: RegExp,
): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (!pattern.test(key)) continue;
    if (typeof value === 'string' && value.length > 0) return value;
    if (typeof value === 'number' && Number.isFinite(value))
      return String(value);
  }
  return undefined;
}

function booleanField(
  fields: ScalarFields,
  pattern: RegExp,
): boolean | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (pattern.test(key) && typeof value === 'boolean') return value;
  }
  return undefined;
}

function shown(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export type PestGroupKind =
  | 'pest'
  | 'weed'
  | 'wildlife'
  | 'beneficial'
  | 'trap'
  | 'disease'
  | 'pressure';

export const PEST_GROUP_KINDS: readonly PestGroupKind[] = [
  'pest',
  'weed',
  'wildlife',
  'beneficial',
  'trap',
  'disease',
  'pressure',
];

const GROUP_MATCHERS: readonly {
  readonly kind: PestGroupKind;
  readonly pattern: RegExp;
}[] = [
  { kind: 'beneficial', pattern: /beneficial|predator|parasitoid|release/i },
  { kind: 'wildlife', pattern: /wildlife|depredat|deer|rodent|bird/i },
  { kind: 'trap', pattern: /trap|sticky/i },
  { kind: 'weed', pattern: /weed/i },
  { kind: 'disease', pattern: /disease|fung|blight|rot/i },
  { kind: 'pressure', pattern: /pressure|threshold|infestation|scout/i },
  { kind: 'pest', pattern: /pest|insect|aphid|mite|bug/i },
];

/** Humanise a pest id for player-facing text; the raw id stays in the title. */
export function pestIdLabel(id: string): string {
  const spaced = id.replaceAll('_', ' ').trim();
  if (spaced.length === 0) return id;
  return spaced.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function groupKindFor(kind: string): PestGroupKind | undefined {
  return GROUP_MATCHERS.find((entry) => entry.pattern.test(kind))?.kind;
}

export interface PestGroupRecord {
  readonly id: string;
  readonly label?: string;
  readonly fields: ScalarFields;
}

export interface PestGroup {
  readonly kind: PestGroupKind;
  readonly records: readonly PestGroupRecord[];
}

/** Groups pest-domain records under the seven known kinds, keeping scalar fields. */
export function pestGroups(records: readonly EntityRecordView[]): PestGroup[] {
  const known = records.flatMap((record) => {
    const kind = groupKindFor(record.kind);
    return kind === undefined ? [] : [{ kind, record }];
  });
  const buckets = groupBy(known, (entry) => entry.kind);
  return PEST_GROUP_KINDS.filter((kind) => buckets[kind] !== undefined).map(
    (kind) => ({
      kind,
      records: (buckets[kind] ?? []).map(({ record }) => ({
        id: record.id,
        ...(record.label === undefined ? {} : { label: record.label }),
        fields: scalarFields(record.fields),
      })),
    }),
  );
}

export type ThresholdState = 'above' | 'near' | 'below' | 'unknown';

export interface ThresholdStatus {
  readonly pressure?: number;
  readonly threshold?: number;
  readonly ratio?: number;
  /** Pressure as a percentage of its threshold, when both are published. */
  readonly ratioPct?: number;
  readonly status: ThresholdState;
  readonly text: string;
}

const PRESSURE_KEY = /pressure|infestation|level|severity/i;
const THRESHOLD_KEY = /threshold|limit/i;
const NEAR_RATIO = 0.8;

/** Compares any reported pressure/level against any reported threshold/limit. */
export function thresholdStatus(
  fields: Readonly<Record<string, unknown>> | undefined,
): ThresholdStatus {
  let pressure: number | undefined;
  let threshold: number | undefined;
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (THRESHOLD_KEY.test(key)) {
      threshold ??= value;
    } else if (PRESSURE_KEY.test(key)) {
      pressure ??= value;
    }
  }
  if (pressure === undefined || threshold === undefined) {
    if (pressure !== undefined) {
      return {
        pressure,
        status: 'unknown',
        text: `Pressure ${shown(pressure)} (threshold not reported)`,
      };
    }
    if (threshold !== undefined) {
      return {
        threshold,
        status: 'unknown',
        text: `Threshold ${shown(threshold)} (pressure not reported)`,
      };
    }
    return { status: 'unknown', text: 'No pressure or threshold reported' };
  }
  const ratio =
    threshold <= 0 ? undefined : Math.round((pressure / threshold) * 100) / 100;
  const status: ThresholdState =
    pressure >= threshold
      ? 'above'
      : (ratio ?? 1) >= NEAR_RATIO
        ? 'near'
        : 'below';
  return {
    pressure,
    threshold,
    ...(ratio === undefined ? {} : { ratio }),
    ...(ratio === undefined ? {} : { ratioPct: Math.round(ratio * 100) }),
    status,
    text: `Pressure ${shown(pressure)} is ${status} threshold ${shown(threshold)}`,
  };
}

export interface ResistanceRisk {
  readonly target: string;
  readonly modes: readonly string[];
  readonly count: number;
  readonly warn: boolean;
  /** True when one mode has been used three or more times: a resistance trip. */
  readonly trip: boolean;
  /** Most-used mode and its repeat count, when one mode repeated. */
  readonly repeatedMode?: string;
  readonly repeatedCount?: number;
  /** Efficacy left as a percentage of the label, when the records carry a debit. */
  readonly efficacyRemainingPct?: number;
  readonly text: string;
}

const TARGET_KEY = /target|pest|problem|species|disease|weed/i;
const MODE_KEY = /mode|moa|chemistry|chemical|group|active.?ingredient/i;
const EFFICACY_DEBIT_KEY = /efficacy.?debit|debit.?efficacy|contamination/i;

interface ModeUse {
  readonly count: number;
  readonly efficacyDebit?: number;
}

function modesByTarget(
  entries: readonly { id: string; label?: string; fields: ScalarFields }[],
): Map<string, Map<string, ModeUse>> {
  const modes = new Map<string, Map<string, ModeUse>>();
  for (const entry of entries) {
    let target: string | undefined;
    let mode: string | undefined;
    for (const [key, value] of Object.entries(entry.fields)) {
      if (typeof value !== 'string' && typeof value !== 'number') continue;
      if (TARGET_KEY.test(key) && target === undefined) {
        target = String(value);
      } else if (MODE_KEY.test(key) && mode === undefined) {
        mode = String(value);
      }
    }
    if (mode === undefined) continue;
    const name = target ?? entry.label ?? entry.id;
    const uses = modes.get(name) ?? new Map<string, ModeUse>();
    const previous = uses.get(mode);
    const debit = numberField(entry.fields, EFFICACY_DEBIT_KEY);
    const efficacyDebit =
      debit === undefined
        ? previous?.efficacyDebit
        : Math.max(previous?.efficacyDebit ?? 0, debit);
    uses.set(mode, {
      count: (previous?.count ?? 0) + 1,
      ...(efficacyDebit === undefined ? {} : { efficacyDebit }),
    });
    modes.set(name, uses);
  }
  return modes;
}

/** Counts distinct treatment modes per target; warns from two modes upward. */
export function resistanceRisk(
  records: readonly EntityRecordView[],
  modeHistory: readonly unknown[] = [],
): ResistanceRisk[] {
  const entries = [
    ...records.map((record) => ({
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      fields: scalarFields(record.fields),
    })),
    ...modeHistory.map((entry) => {
      const record = asRecord(entry);
      return {
        id: typeof record['id'] === 'string' ? record['id'] : 'history',
        ...(typeof record['label'] === 'string'
          ? { label: record['label'] }
          : {}),
        fields: scalarFields(entry),
      };
    }),
  ];
  return sort(
    [...modesByTarget(entries).entries()].map(([target, uses]) => {
      const ranked = sort(
        [...uses.entries()].map(([mode, use]) => ({ mode, ...use })),
        (left, right) =>
          right.count - left.count || left.mode.localeCompare(right.mode),
      );
      const list = ranked.map((entry) => entry.mode);
      const top = ranked[0];
      const warn = list.length >= 2;
      const trip = (top?.count ?? 0) >= 3;
      const efficacyRemainingPct =
        top?.efficacyDebit === undefined
          ? undefined
          : Math.round(
              Math.max(0, Math.min(1, 1 - top.efficacyDebit)) * 1000,
            ) / 10;
      const repeated =
        top === undefined || top.count < 2
          ? ''
          : ` - ${top.mode} repeated ${top.count} times`;
      const efficacy =
        efficacyRemainingPct === undefined
          ? ''
          : `, efficacy now ${efficacyRemainingPct}% of label`;
      const text = trip
        ? `Trip on ${target}${repeated}${efficacy} - rotate chemistry now`
        : warn
          ? `${list.length} treatment modes used against ${target}${repeated}${efficacy} - rotate chemistry to slow resistance`
          : `${list.length} treatment mode used against ${target}`;
      return {
        target,
        modes: list,
        count: list.length,
        warn,
        trip,
        ...(top === undefined || top.count < 2
          ? {}
          : { repeatedMode: top.mode, repeatedCount: top.count }),
        ...(efficacyRemainingPct === undefined ? {} : { efficacyRemainingPct }),
        text,
      };
    }),
    (left, right) =>
      right.count - left.count || left.target.localeCompare(right.target),
  );
}

export type ResistanceBand = 'low' | 'watch' | 'high';

export interface ResistanceModeCount {
  readonly mode: string;
  readonly count: number;
  readonly lastDay?: number;
  /** Persisted sprayer-contamination debit 0..1, when the history carries it. */
  readonly efficacyDebit?: number;
  /** Efficacy left as a percentage of the label, derived from the debit. */
  readonly efficacyRemainingPct?: number;
}

export interface ResistanceHistoryEntry {
  readonly target: string;
  readonly modes: readonly ResistanceModeCount[];
  readonly distinctModes: number;
  readonly risk: ResistanceBand;
  readonly note: string;
}

const TREATMENT_KIND =
  /spray|treatment|application|herbicide|fungicide|insecticide|pesticide|drench|chemical|tank.?mix/i;
const HISTORY_TARGET_KEYS = [
  /target/i,
  /pest/i,
  /disease/i,
  /weed/i,
  /species/i,
  /crop/i,
] as const;
const HISTORY_MODE_KEYS = [
  /mode/i,
  /active/i,
  /ingredient/i,
  /product/i,
  /chemical/i,
] as const;
const HISTORY_DAY_KEY = /day$|date$/i;

function prioritizedStringField(
  fields: ScalarFields,
  patterns: readonly RegExp[],
): string | undefined {
  for (const pattern of patterns) {
    const value = stringField(fields, pattern);
    if (value !== undefined) return value;
  }
  return undefined;
}
const RESISTANCE_RANK: Record<ResistanceBand, number> = {
  high: 0,
  watch: 1,
  low: 2,
};

function resistanceNote(
  modes: readonly ResistanceModeCount[],
  total: number,
  risk: ResistanceBand,
): string {
  const top = modes[0];
  if (top === undefined) return 'No treatment modes recorded';
  if (top.efficacyRemainingPct !== undefined) {
    return `${top.mode} repeated ${top.count} times - efficacy now ${top.efficacyRemainingPct}% of label`;
  }
  if (risk === 'high') return `${top.mode} repeated ${top.count} times`;
  if (risk === 'watch') {
    return modes.length >= 2
      ? `${modes.length} modes used across ${total} treatments`
      : `${top.mode} repeated ${top.count} times`;
  }
  return `${total} treatment${total === 1 ? '' : 's'} recorded`;
}

/** Groups spray/treatment records by target and counts mode-of-action repeats. */
export function resistanceHistory(
  records: readonly EntityRecordView[],
): ResistanceHistoryEntry[] {
  const targets = new Map<
    string,
    Map<string, { count: number; lastDay?: number; efficacyDebit?: number }>
  >();
  for (const record of records) {
    if (!TREATMENT_KIND.test(record.kind)) continue;
    const fields = scalarFields(record.fields);
    const mode = prioritizedStringField(fields, HISTORY_MODE_KEYS);
    if (mode === undefined) continue;
    const target =
      prioritizedStringField(fields, HISTORY_TARGET_KEYS) ??
      record.label ??
      record.id;
    const day = numberField(fields, HISTORY_DAY_KEY);
    const efficacyDebit = numberField(
      fields,
      /efficacy.?debit|debit.?efficacy|contamination/i,
    );
    const modes =
      targets.get(target) ??
      new Map<
        string,
        { count: number; lastDay?: number; efficacyDebit?: number }
      >();
    const entry: { count: number; lastDay?: number; efficacyDebit?: number } =
      modes.get(mode) ?? { count: 0 };
    entry.count += 1;
    if (
      day !== undefined &&
      (entry.lastDay === undefined || day > entry.lastDay)
    ) {
      entry.lastDay = day;
    }
    if (
      efficacyDebit !== undefined &&
      (entry.efficacyDebit === undefined || efficacyDebit > entry.efficacyDebit)
    ) {
      entry.efficacyDebit = efficacyDebit;
    }
    modes.set(mode, entry);
    targets.set(target, modes);
  }
  return sort(
    [...targets.entries()].map(([target, counts]) => {
      const modes = sort(
        [...counts.entries()].map(([mode, info]) => ({
          mode,
          count: info.count,
          ...(info.lastDay === undefined ? {} : { lastDay: info.lastDay }),
          ...(info.efficacyDebit === undefined
            ? {}
            : {
                efficacyDebit: info.efficacyDebit,
                efficacyRemainingPct:
                  Math.round(
                    Math.max(0, Math.min(1, 1 - info.efficacyDebit)) * 1000,
                  ) / 10,
              }),
        })),
        (left, right) =>
          right.count - left.count || left.mode.localeCompare(right.mode),
      );
      const total = modes.reduce((sum, entry) => sum + entry.count, 0);
      const repeat = modes[0]?.count ?? 0;
      const distinctModes = modes.length;
      const risk: ResistanceBand =
        repeat >= 3 || (distinctModes <= 1 && total >= 3)
          ? 'high'
          : distinctModes >= 2 || repeat >= 2
            ? 'watch'
            : 'low';
      return {
        target,
        modes,
        distinctModes,
        risk,
        note: resistanceNote(modes, total, risk),
      };
    }),
    (left, right) =>
      RESISTANCE_RANK[left.risk] - RESISTANCE_RANK[right.risk] ||
      left.target.localeCompare(right.target),
  );
}

/** One plain-language sentence for a target's resistance band. */
export function resistanceAdvice(entry: ResistanceHistoryEntry): string {
  if (entry.risk === 'high') {
    return `High resistance risk on ${entry.target}: switch to a different mode of action before spraying again.`;
  }
  if (entry.risk === 'watch') {
    return `Watch resistance on ${entry.target}: keep alternating modes and avoid repeating the same product.`;
  }
  return `Low resistance risk on ${entry.target}: keep rotating modes and scout after each treatment.`;
}

/** One field's persisted same-mode resistance and the spray that set it. */
export interface ResistanceProgram {
  readonly fieldId: string;
  /** Persisted same-mode factor 0..1; the engine's spray gate is not published. */
  readonly resistance: number;
  readonly lastSprayMode?: string;
  readonly lastSprayProductId?: string;
  readonly lastSprayDay?: number;
  readonly lastSprayYearIndex?: number;
}

/**
 * Persisted field resistance programs from the field observation's
 * `sprayResistance` block. Only fields that carry a finite factor are
 * returned; no factor is reconstructed from spray records.
 */
export function resistancePrograms(
  fields: readonly unknown[],
): ResistanceProgram[] {
  const programs: ResistanceProgram[] = [];
  fields.forEach((raw, index) => {
    const field = asRecord(raw);
    const idValue = field['fieldId'] ?? field['field_id'] ?? field['id'];
    const fieldId =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const resistance = asRecord(field['sprayResistance']);
    const factor = resistance['sameModeResistance'];
    if (typeof factor !== 'number' || !Number.isFinite(factor)) return;
    const lastSpray = asRecord(resistance['lastSpray']);
    const mode = lastSpray['modeOfAction'];
    const productId = lastSpray['productId'];
    const day = lastSpray['day'];
    const yearIndex = lastSpray['yearIndex'];
    programs.push({
      fieldId,
      resistance: factor,
      ...(typeof mode === 'string' && mode.length > 0
        ? { lastSprayMode: mode }
        : {}),
      ...(typeof productId === 'string' && productId.length > 0
        ? { lastSprayProductId: productId }
        : {}),
      ...(typeof day === 'number' && Number.isFinite(day)
        ? { lastSprayDay: day }
        : {}),
      ...(typeof yearIndex === 'number' && Number.isFinite(yearIndex)
        ? { lastSprayYearIndex: yearIndex }
        : {}),
    });
  });
  return sort(
    programs,
    (left, right) =>
      right.resistance - left.resistance ||
      left.fieldId.localeCompare(right.fieldId),
  );
}

/* ------------------------------------------------------------------ */
/* Crop protection label catalog                                      */
/* ------------------------------------------------------------------ */

/** One crop-protection product label exactly as the engine publishes it. */
export interface ProtectionLabelRow {
  readonly productId: string;
  readonly maxRateLPerAcre: number;
  readonly annualMaxRateLPerAcre?: number;
  readonly maxWindMs: number;
  readonly maxWindMph: number;
  /** Same wind cap in km/h, for a metric-first surface. */
  readonly maxWindKph?: number;
  readonly phiDays: number;
  readonly reiHours: number;
  readonly rainfastHours: number;
  readonly bufferM: number;
  /** Buffer converted at 3.28084 ft/m; the engine value stays metres. */
  readonly bufferFt?: number;
  readonly plantBackDays?: number;
  readonly stageCutoffStage?: string;
  readonly stageWindow?: readonly string[];
  readonly restrictedUse?: boolean;
  readonly bloomRestricted: boolean;
  readonly crops?: readonly string[];
  readonly minTemperatureF?: number;
  readonly maxTemperatureF?: number;
}

export interface ProtectionLabelCatalog {
  readonly labels: readonly ProtectionLabelRow[];
  readonly stageLadder: readonly string[];
  readonly reiModes: readonly string[];
  readonly basis?: string;
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function textList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out = value.filter(
    (entry): entry is string => typeof entry === 'string' && entry.length > 0,
  );
  return out.length === 0 ? undefined : out;
}

/**
 * Reads the engine crop-protection label table from the pest desk view. A row
 * is kept only when every mandatory label magnitude is a finite number, so a
 * missing field is never shown as zero.
 */
export function protectionLabelCatalog(
  source: unknown,
): ProtectionLabelCatalog {
  const pest = asRecord(source);
  const labels: ProtectionLabelRow[] = [];
  for (const raw of Array.isArray(pest['labels']) ? pest['labels'] : []) {
    const row = asRecord(raw);
    const productId = row['productId'];
    if (typeof productId !== 'string' || productId.length === 0) continue;
    const maxRateLPerAcre = finiteNumber(row['maxRateLPerAcre']);
    const maxWindMs = finiteNumber(row['maxWindMs']);
    const maxWindMph = finiteNumber(row['maxWindMph']);
    const phiDays = finiteNumber(row['phiDays']);
    const reiHours = finiteNumber(row['reiHours']);
    const rainfastHours = finiteNumber(row['rainfastHours']);
    const bufferM = finiteNumber(row['bufferM']);
    if (
      maxRateLPerAcre === undefined ||
      maxWindMs === undefined ||
      maxWindMph === undefined ||
      phiDays === undefined ||
      reiHours === undefined ||
      rainfastHours === undefined ||
      bufferM === undefined
    ) {
      continue;
    }
    const annualMax = finiteNumber(row['annualMaxRateLPerAcre']);
    const plantBackDays = finiteNumber(row['plantBackDays']);
    const minTemperatureF = finiteNumber(row['minTemperatureF']);
    const maxTemperatureF = finiteNumber(row['maxTemperatureF']);
    const stageWindow = textList(row['stageWindow']);
    const crops = textList(row['crops']);
    labels.push({
      productId,
      maxRateLPerAcre,
      ...(annualMax === undefined ? {} : { annualMaxRateLPerAcre: annualMax }),
      maxWindMs,
      maxWindMph,
      maxWindKph: Math.round(maxWindMs * 3.6 * 10) / 10,
      phiDays,
      reiHours,
      rainfastHours,
      bufferM,
      bufferFt: Math.round(bufferM * 3.28084 * 10) / 10,
      ...(plantBackDays === undefined ? {} : { plantBackDays }),
      ...(typeof row['stageCutoffStage'] === 'string'
        ? { stageCutoffStage: row['stageCutoffStage'] }
        : {}),
      ...(stageWindow === undefined ? {} : { stageWindow }),
      ...(typeof row['restrictedUse'] === 'boolean'
        ? { restrictedUse: row['restrictedUse'] }
        : {}),
      bloomRestricted: row['bloomRestricted'] === true,
      ...(crops === undefined ? {} : { crops }),
      ...(minTemperatureF === undefined ? {} : { minTemperatureF }),
      ...(maxTemperatureF === undefined ? {} : { maxTemperatureF }),
    });
  }
  return {
    labels,
    stageLadder: textList(pest['stageLadder']) ?? [],
    reiModes: textList(pest['reiModes']) ?? [],
    ...(typeof pest['labelBasis'] === 'string'
      ? { basis: pest['labelBasis'] }
      : {}),
  };
}

export interface BeneficialReleaseCard {
  readonly id: string;
  readonly targets: readonly string[];
  readonly centsPerAcre?: number;
  readonly acres?: number;
  readonly totalCents?: number;
  readonly durationDays?: number;
  readonly provisionalBand?: string;
  readonly expiresDay?: number;
  readonly status?: string;
  /** Beneficial organism id carried by the record, when it names one. */
  readonly beneficialId?: string;
  /** Release cap reported by the record, when one applies. */
  readonly cap?: number;
}

const BENEFICIAL_KIND = /beneficial|release|predator|parasitoid/i;

function targetList(
  fields: ScalarFields,
  links: readonly string[] | undefined,
): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(fields)) {
    if (!/target|pest|species|problem/i.test(key)) continue;
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    for (const part of String(value).split(/[,;]+/)) {
      const trimmed = part.trim();
      if (trimmed.length > 0 && !out.includes(trimmed)) out.push(trimmed);
    }
  }
  if (out.length === 0 && links !== undefined) {
    for (const link of links) {
      if (!out.includes(link)) out.push(link);
    }
  }
  return out;
}

/** Release cards: price per acre x acres gives the transparent total. */
export function beneficialRelease(
  records: readonly EntityRecordView[],
): BeneficialReleaseCard[] {
  return records
    .filter((record) => BENEFICIAL_KIND.test(record.kind))
    .map((record) => {
      const fields = scalarFields(record.fields);
      const centsPerAcre = numberField(
        fields,
        /cents.?per.?acre|cost.?per.?acre|price.?per.?acre|rate.?per.?acre/i,
      );
      const acres = ((): number | undefined => {
        for (const [key, value] of Object.entries(fields)) {
          if (typeof value !== 'number') continue;
          if (/per.?acre|cents/i.test(key)) continue;
          if (/acres?/i.test(key)) return value;
        }
        return undefined;
      })();
      const reportedTotal = numberField(
        fields,
        /total.?cents|total.?cost|cost.?cents/i,
      );
      const totalCents =
        reportedTotal ??
        (centsPerAcre !== undefined && acres !== undefined
          ? Math.round(centsPerAcre * acres)
          : undefined);
      const durationDays = numberField(
        fields,
        /duration.?days|days.?remaining|days.?left|persistence/i,
      );
      const provisionalBand = stringField(
        fields,
        /provisional|band|confidence/i,
      );
      const expiresDay = numberField(fields, /expires|expiry|until.?day/i);
      const status = stringField(fields, /status|state/i);
      const beneficialId = stringField(fields, /beneficial/i);
      const cap = numberField(fields, /cap|max.?releases?|limit/i);
      return {
        id: record.id,
        targets: targetList(fields, record.links),
        ...(centsPerAcre === undefined ? {} : { centsPerAcre }),
        ...(acres === undefined ? {} : { acres }),
        ...(totalCents === undefined ? {} : { totalCents }),
        ...(durationDays === undefined ? {} : { durationDays }),
        ...(provisionalBand === undefined ? {} : { provisionalBand }),
        ...(expiresDay === undefined ? {} : { expiresDay }),
        ...(status === undefined ? {} : { status }),
        ...(beneficialId === undefined ? {} : { beneficialId }),
        ...(cap === undefined ? {} : { cap }),
      };
    });
}

export interface WildlifeControlRow {
  readonly id: string;
  readonly control: string;
  /** Field the control was installed on, when the engine publishes it. */
  readonly fieldId?: string;
  readonly efficacy?: number;
  readonly daysLeft?: number;
  readonly habituated?: boolean;
  readonly damageCents?: number;
  readonly damageShare?: number;
  readonly cap?: number;
}

/** Installed-control cap counted for one field. */
export interface WildlifeFieldCap {
  readonly fieldId: string;
  readonly used: number;
  readonly cap?: number;
  readonly text: string;
}

export interface WildlifeControlSummary {
  readonly rows: readonly WildlifeControlRow[];
  readonly used: number;
  readonly cap?: number;
  readonly text: string;
  /** Per-field counts, so one field's controls never fill another's cap. */
  readonly byField: readonly WildlifeFieldCap[];
}

const WILDLIFE_KIND = /wildlife|control|trap|depredat/i;
const CONTROL_KIND = /control|trap/i;

/** Wildlife rows plus an installed-control cap summary such as `3 of 4`. */
export function wildlifeControls(
  records: readonly EntityRecordView[],
  fields: readonly unknown[] = [],
): WildlifeControlSummary {
  const rows: WildlifeControlRow[] = [];
  let cap: number | undefined;
  for (const record of records) {
    if (!WILDLIFE_KIND.test(record.kind)) continue;
    const scalars = scalarFields(record.fields);
    const reportedCap = numberField(scalars, /cap|max.?controls?|limit/i);
    if (reportedCap !== undefined) {
      cap = cap === undefined ? reportedCap : Math.max(cap, reportedCap);
    }
    const control = stringField(
      scalars,
      /^(control|controlId|control_id|controlName|control_name|name|type|kind)$/i,
    );
    if (control === undefined && !CONTROL_KIND.test(record.kind)) continue;
    const expiresDay = numberField(scalars, /expires|expiry|until.?day/i);
    const today = numberField(scalars, /current.?day|today/i);
    const reportedDaysLeft = numberField(
      scalars,
      /days.?left|days.?remaining|remaining.?days/i,
    );
    const daysLeft =
      reportedDaysLeft ??
      (expiresDay !== undefined && today !== undefined
        ? Math.max(0, expiresDay - today)
        : undefined);
    const efficacy = numberField(scalars, /efficacy|effectiveness/i);
    const habituation = numberField(scalars, /habituat/i);
    const habituated =
      booleanField(scalars, /habituat/i) ??
      (habituation === undefined ? undefined : habituation > 0);
    const damageCents = numberField(
      scalars,
      /damage.?cents|loss.?cents|damage.?cost/i,
    );
    const damageShare = numberField(scalars, /damage.?share|share|pct/i);
    const fieldId = stringField(scalars, /^field(Id|_id)$/i);
    rows.push({
      id: record.id,
      control: control ?? record.label ?? record.kind,
      ...(fieldId === undefined ? {} : { fieldId }),
      ...(efficacy === undefined ? {} : { efficacy }),
      ...(daysLeft === undefined ? {} : { daysLeft }),
      ...(habituated === undefined ? {} : { habituated }),
      ...(damageCents === undefined ? {} : { damageCents }),
      ...(damageShare === undefined ? {} : { damageShare }),
      ...(reportedCap === undefined ? {} : { cap: reportedCap }),
    });
  }
  // Installed controls from each field observation, so every row names the
  // field it was installed on and the per-field cap can be counted.
  for (const fieldEntry of fields) {
    const field = asRecord(fieldEntry);
    const observation = asRecord(field['wildlifeObservation']);
    const controls = Array.isArray(observation['controls'])
      ? observation['controls']
      : [];
    if (controls.length === 0) continue;
    const idValue = field['fieldId'] ?? field['field_id'] ?? field['id'];
    const fieldId =
      typeof idValue === 'string' && idValue.length > 0 ? idValue : undefined;
    for (const entry of controls) {
      const control = asRecord(entry);
      const id = typeof control['id'] === 'string' ? control['id'] : undefined;
      if (id === undefined) continue;
      if (rows.some((row) => row.id === id)) continue;
      const name = stringField(
        control,
        /^(name|controlId|control_id|control)$/i,
      );
      const efficacy = numberField(control, /efficacy|effectiveness/i);
      const daysLeft = numberField(
        control,
        /days.?left|days.?remaining|remaining.?days/i,
      );
      rows.push({
        id,
        control: name ?? id,
        ...(fieldId === undefined ? {} : { fieldId }),
        ...(efficacy === undefined ? {} : { efficacy }),
        ...(daysLeft === undefined ? {} : { daysLeft }),
      });
    }
  }
  const used = rows.length;
  const byField: WildlifeFieldCap[] = [];
  for (const fieldId of [
    ...new Set(
      rows.flatMap((row) => (row.fieldId === undefined ? [] : [row.fieldId])),
    ),
  ]) {
    const fieldUsed = rows.filter((row) => row.fieldId === fieldId).length;
    byField.push({
      fieldId,
      used: fieldUsed,
      ...(cap === undefined ? {} : { cap }),
      text: cap === undefined ? String(fieldUsed) : `${fieldUsed} of ${cap}`,
    });
  }
  return {
    rows,
    used,
    ...(cap === undefined ? {} : { cap }),
    text: cap === undefined ? String(used) : `${used} of ${cap}`,
    byField,
  };
}

export interface PlantBackWindow {
  readonly fieldId: string;
  readonly safeDay: number;
  readonly basis: string;
}

const DIRECT_SAFE_DAY =
  /safe.?day|plant.?back.?until|plant.?back.?day|replant.?day|earliest.?plant.?day/i;
const PLANT_BACK_DAYS = /plant.?back.?days|plant.?back/i;
const APPLIED_DAY = /applied.?day|application.?day|last.?applied|spray.?day/i;

/** Earliest safe plant-back day, only when a field reports one. */
export function plantBackWindow(
  fields: readonly unknown[],
): PlantBackWindow | undefined {
  let earliest: PlantBackWindow | undefined;
  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const idValue = record['fieldId'] ?? record['field_id'] ?? record['id'];
    const fieldId =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const values = scalarFields(record);
    let safeDay: number | undefined;
    let basis: string | undefined;
    for (const [key, value] of Object.entries(values)) {
      if (typeof value !== 'number' || /days/i.test(key)) continue;
      if (!DIRECT_SAFE_DAY.test(key)) continue;
      safeDay = value;
      basis = key;
      break;
    }
    if (safeDay === undefined) {
      const days = numberField(values, PLANT_BACK_DAYS);
      const applied = numberField(values, APPLIED_DAY);
      if (days !== undefined && applied !== undefined) {
        safeDay = applied + days;
        basis = 'appliedDay + plantBackDays';
      }
    }
    if (safeDay === undefined || basis === undefined) return;
    if (earliest === undefined || safeDay < earliest.safeDay) {
      earliest = { fieldId, safeDay, basis };
    }
  });
  return earliest;
}

/* ------------------------------------------------------------------ */
/* Beneficial release planner                                          */
/* ------------------------------------------------------------------ */

export interface BeneficialProfile {
  readonly id: string;
  readonly name: string;
  readonly targetPestIds: readonly string[];
  readonly efficacy: number;
  readonly costCentsPerAcre: number;
  readonly persistenceDays: number;
}

export interface BeneficialCatalogue {
  readonly profiles: readonly BeneficialProfile[];
  readonly maxActivePerField?: number;
  readonly enablingTool?: string;
}

/**
 * Static beneficial catalogue the server projects from the same authority the
 * release tool uses. Absent profiles stay absent; nothing is filled in here.
 */
export function beneficialCatalogue(source: unknown): BeneficialCatalogue {
  const record = asRecord(source);
  const profiles = Array.isArray(record['profiles'])
    ? record['profiles'].flatMap((raw) => {
        const profile = asRecord(raw);
        const id = stringField(scalarFields(profile), /^id$/i);
        if (id === undefined) return [];
        const targets = Array.isArray(profile['targetPestIds'])
          ? profile['targetPestIds'].filter(
              (target): target is string => typeof target === 'string',
            )
          : [];
        const fields = scalarFields(profile);
        return [
          {
            id,
            name: stringField(fields, /^name$/i) ?? id,
            targetPestIds: targets,
            efficacy: numberField(fields, /efficacy/i) ?? 0,
            costCentsPerAcre:
              numberField(fields, /cost.?cents.?per.?acre/i) ?? 0,
            persistenceDays: numberField(fields, /persistence.?days/i) ?? 0,
          },
        ];
      })
    : [];
  const maxActivePerField = numberField(
    scalarFields(record),
    /max.?active.?per.?field/i,
  );
  const enablingTool = stringField(scalarFields(record), /enabling.?tool/i);
  return {
    profiles,
    ...(maxActivePerField === undefined ? {} : { maxActivePerField }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
  };
}

export interface BeneficialPlannerRow extends BeneficialProfile {
  /** Releases already recorded for this beneficial (by id or target). */
  readonly activeReleases: number;
  /** Target chips already covered by an active release. */
  readonly coveredTargets: readonly string[];
  readonly cap?: number;
  readonly capReached: boolean;
  readonly anyTargetReleased: boolean;
}

/**
 * One row per beneficial: targets as chips, per-acre cost and persistence from
 * the catalogue, and the active-release count against the engine cap.
 */
export function beneficialPlanner(
  catalogue: BeneficialCatalogue,
  releases: readonly BeneficialReleaseCard[],
): readonly BeneficialPlannerRow[] {
  const recordCap = releases.reduce<number | undefined>(
    (found, card) =>
      card.cap === undefined ? found : Math.max(found ?? 0, card.cap),
    undefined,
  );
  const cap = catalogue.maxActivePerField ?? recordCap;
  return catalogue.profiles.map((profile) => {
    // A release record's targets are its species link, not pest ids, so a
    // release covers a profile when it names that beneficial - by id, by its
    // display name, or (legacy records) by one of its target pest ids.
    const namesProfile = (release: BeneficialReleaseCard): boolean =>
      release.beneficialId === profile.id ||
      release.targets.some(
        (target) =>
          target.toLowerCase() === profile.id.toLowerCase() ||
          target.toLowerCase() === profile.name.toLowerCase(),
      );
    const matching = releases.filter(
      (release) =>
        namesProfile(release) ||
        release.targets.some((target) =>
          profile.targetPestIds.includes(target),
        ),
    );
    const covered = new Set(
      matching.flatMap((release) =>
        namesProfile(release)
          ? profile.targetPestIds
          : release.targets.filter((target) =>
              profile.targetPestIds.includes(target),
            ),
      ),
    );
    return {
      ...profile,
      activeReleases: matching.length,
      coveredTargets: [...covered],
      ...(cap === undefined ? {} : { cap }),
      capReached: cap !== undefined && matching.length >= cap,
      anyTargetReleased: matching.length > 0,
    };
  });
}

export interface BeneficialComparison {
  readonly left: BeneficialPlannerRow;
  readonly right: BeneficialPlannerRow;
  readonly sharedTargets: readonly string[];
  readonly note: string;
}

/**
 * Side-by-side strip for two beneficials (wasp vs lacewing by default) built
 * only from catalogue values, with the shared and distinct target guilds named.
 */
export function beneficialComparison(
  rows: readonly BeneficialPlannerRow[],
  leftId = 'parasitic_wasp',
  rightId = 'lacewing',
): BeneficialComparison | undefined {
  const left = rows.find((row) => row.id === leftId);
  const right = rows.find((row) => row.id === rightId);
  if (left === undefined || right === undefined) return undefined;
  const shared = left.targetPestIds.filter((target) =>
    right.targetPestIds.includes(target),
  );
  const leftOnly = left.targetPestIds.filter(
    (target) => !right.targetPestIds.includes(target),
  );
  const rightOnly = right.targetPestIds.filter(
    (target) => !left.targetPestIds.includes(target),
  );
  const rate = (row: BeneficialPlannerRow) =>
    `${row.name}: ${Math.round(row.efficacy * 100)}% efficacy, ${row.costCentsPerAcre}c/ac, ${row.persistenceDays} d`;
  const targets = (ids: readonly string[]) =>
    ids.length === 0 ? 'no distinct target' : ids.join(', ');
  return {
    left,
    right,
    sharedTargets: shared,
    note: `${rate(left)} targets ${targets(left.targetPestIds)}. ${rate(right)} targets ${targets(right.targetPestIds)}. ${shared.length === 0 ? 'They share no target,' : `Both suppress ${shared.join(', ')},`} wasp covers ${targets(leftOnly)}, lacewing covers ${targets(rightOnly)}. Pick by the pest actually scouted, not by price alone.`,
  };
}

/* ------------------------------------------------------------------ */
/* Wildlife species cards                                              */
/* ------------------------------------------------------------------ */

export interface WildlifeControlProfile {
  readonly id: string;
  readonly name: string;
  readonly targetIds: readonly string[];
  readonly costCentsPerAcre: number;
  readonly efficacy: number;
  readonly persistenceDays: number;
  readonly habituationPerDay: number;
}

export interface WildlifeSpeciesProfile {
  readonly id: string;
  readonly name: string;
  readonly crops: readonly string[];
  readonly peakDay: number;
  readonly spreadDays: number;
  readonly vulnerableFromDay: number;
  readonly vulnerableToDay: number;
  readonly damagePerAnimalDay: number;
  readonly economicThreshold: number;
  /** Which part of its season the species is in on the run day. */
  readonly flockPhase?: string;
}

export interface WildlifeCatalogue {
  readonly controls: readonly WildlifeControlProfile[];
  readonly species: readonly WildlifeSpeciesProfile[];
  readonly maxControlsPerField?: number;
  readonly maxDamageShare?: number;
  readonly cropValueCentsPerAcre?: number;
  readonly enablingTool?: string;
}

/** Wildlife catalogue and species profiles exactly as the server projects them. */
export function wildlifeCatalogue(source: unknown): WildlifeCatalogue {
  const record = asRecord(source);
  const controls = Array.isArray(record['controls'])
    ? record['controls'].flatMap((raw) => {
        const control = asRecord(raw);
        const fields = scalarFields(control);
        const id = stringField(fields, /^id$/i);
        if (id === undefined) return [];
        const targets = Array.isArray(control['targetIds'])
          ? control['targetIds'].filter(
              (target): target is string => typeof target === 'string',
            )
          : [];
        return [
          {
            id,
            name: stringField(fields, /^name$/i) ?? id,
            targetIds: targets,
            costCentsPerAcre:
              numberField(fields, /cost.?cents.?per.?acre/i) ?? 0,
            efficacy: numberField(fields, /efficacy/i) ?? 0,
            persistenceDays: numberField(fields, /persistence.?days/i) ?? 0,
            habituationPerDay:
              numberField(fields, /habituation.?per.?day/i) ?? 0,
          },
        ];
      })
    : [];
  const species = Array.isArray(record['species'])
    ? record['species'].flatMap((raw) => {
        const profile = asRecord(raw);
        const fields = scalarFields(profile);
        const id = stringField(fields, /^id$/i);
        if (id === undefined) return [];
        const crops = Array.isArray(profile['crops'])
          ? profile['crops'].filter(
              (crop): crop is string => typeof crop === 'string',
            )
          : [];
        return [
          {
            id,
            name: stringField(fields, /^name$/i) ?? id,
            crops,
            peakDay: numberField(fields, /peak.?day/i) ?? 0,
            spreadDays: numberField(fields, /spread.?days/i) ?? 0,
            vulnerableFromDay:
              numberField(fields, /vulnerable.?from.?day/i) ?? 0,
            vulnerableToDay: numberField(fields, /vulnerable.?to.?day/i) ?? 365,
            damagePerAnimalDay:
              numberField(fields, /damage.?per.?animal.?day/i) ?? 0,
            economicThreshold: numberField(fields, /economic.?threshold/i) ?? 0,
            ...(() => {
              const flockPhase = stringField(fields, /flock.?phase/i);
              return flockPhase === undefined ? {} : { flockPhase };
            })(),
          },
        ];
      })
    : [];
  const maxControlsPerField = numberField(
    scalarFields(record),
    /max.?controls.?per.?field/i,
  );
  const maxDamageShare = numberField(
    scalarFields(record),
    /max.?damage.?share/i,
  );
  const cropValueCentsPerAcre = numberField(
    scalarFields(record),
    /crop.?value.?cents.?per.?acre/i,
  );
  const enablingTool = stringField(scalarFields(record), /enabling.?tool/i);
  return {
    controls,
    species,
    ...(maxControlsPerField === undefined ? {} : { maxControlsPerField }),
    ...(maxDamageShare === undefined ? {} : { maxDamageShare }),
    ...(cropValueCentsPerAcre === undefined ? {} : { cropValueCentsPerAcre }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
  };
}

export interface WildlifeSpeciesCard extends WildlifeSpeciesProfile {
  /** True when the run day is inside the species' vulnerable window. */
  readonly inSeason: boolean;
  readonly seasonSummary: string;
  readonly controls: readonly WildlifeControlProfile[];
  readonly installed: readonly WildlifeControlRow[];
  readonly cap?: number;
  readonly capReached: boolean;
  readonly maxDamageShare?: number;
  readonly cropValueCentsPerAcre?: number;
}

/**
 * The per-acre damage the break-even line repays: the cheapest control that
 * targets the species. The engine's threshold is where preventable loss equals
 * treatment cost, so this is the money already published as a pressure line.
 */
export function wildlifeBreakEvenCentsPerAcre(
  controls: readonly { readonly costCentsPerAcre: number }[],
): number | undefined {
  if (controls.length === 0) return undefined;
  return Math.min(...controls.map((control) => control.costCentsPerAcre));
}

/**
 * Species cards (deer, goose, crow, vole, rabbit) from the projected catalogue
 * and installed control records. Season state uses the run-day window; a
 * control with no published efficacy stays an empty column, never a guess.
 */
export function wildlifeSpeciesCards(
  catalogue: WildlifeCatalogue,
  records: readonly EntityRecordView[],
  currentDay?: number,
  fields?: readonly unknown[],
): readonly WildlifeSpeciesCard[] {
  const installed = wildlifeControls(records);
  const hasPlantedStand =
    fields === undefined
      ? undefined
      : fields.some((raw) => {
          const record = asRecord(raw);
          const crop = record['crop'];
          if (
            typeof record['cropId'] === 'string' &&
            record['cropId'].length > 0
          ) {
            return true;
          }
          if (typeof crop === 'string' && crop.length > 0) return true;
          const cropRecord = asRecord(crop);
          return (
            typeof cropRecord['id'] === 'string' && cropRecord['id'].length > 0
          );
        });
  return catalogue.species.map((profile) => {
    const controls = catalogue.controls.filter((control) =>
      control.targetIds.includes(profile.id),
    );
    const rows = installed.rows.filter((row) =>
      controls.some(
        (control) =>
          row.control.toLowerCase() === control.id.toLowerCase() ||
          row.control.toLowerCase() === control.name.toLowerCase(),
      ),
    );
    const cap = catalogue.maxControlsPerField;
    const inWindow =
      currentDay === undefined
        ? true
        : currentDay >= profile.vulnerableFromDay &&
          currentDay <= profile.vulnerableToDay;
    const inSeason = inWindow && (hasPlantedStand ?? true);
    return {
      ...profile,
      inSeason,
      seasonSummary: `Peak day ${profile.peakDay}, spread ${profile.spreadDays} days; vulnerable day ${profile.vulnerableFromDay}-${profile.vulnerableToDay}. ${
        !inWindow
          ? 'Outside the vulnerable window.'
          : inSeason
            ? 'In season now.'
            : 'In the vulnerable window, but no field carries a planted stand.'
      }`,
      controls,
      installed: rows,
      ...(cap === undefined ? {} : { cap }),
      capReached: cap !== undefined && rows.length >= cap,
      ...(catalogue.maxDamageShare === undefined
        ? {}
        : { maxDamageShare: catalogue.maxDamageShare }),
      ...(catalogue.cropValueCentsPerAcre === undefined
        ? {}
        : { cropValueCentsPerAcre: catalogue.cropValueCentsPerAcre }),
    };
  });
}

export interface WildlifeFieldSpeciesChip {
  readonly id: string;
  readonly name: string;
  readonly pressure: number | null;
  readonly vulnerableToday: boolean;
  readonly damageRemaining: number | null;
}

export interface WildlifeFieldChip {
  readonly fieldId: string;
  readonly pressure: number | null;
  readonly ageDays: number | null;
  readonly confidencePct: number | null;
  readonly stale: boolean;
  readonly birdDamagePct?: number;
  /** Per-species fresh pressure from the engine's wildlife observation. */
  readonly species?: readonly WildlifeFieldSpeciesChip[];
}

function wildlifeFieldSpecies(
  value: unknown,
): readonly WildlifeFieldSpeciesChip[] | undefined {
  const rows = Array.isArray(value) ? value : [];
  const species = rows.slice(0, 12).flatMap((entry) => {
    const row = asRecord(entry);
    const id = row['id'];
    const name = row['name'];
    if (typeof id !== 'string' || id.length === 0) return [];
    return [
      {
        id,
        name: typeof name === 'string' && name.length > 0 ? name : id,
        pressure: typeof row['pressure'] === 'number' ? row['pressure'] : null,
        vulnerableToday: row['vulnerableToday'] === true,
        damageRemaining:
          typeof row['damageRemaining'] === 'number'
            ? row['damageRemaining']
            : null,
      },
    ];
  });
  return species.length === 0 ? undefined : species;
}

/**
 * Per-field wildlife scouting chips from the field observation. A stale
 * observation keeps its age and a stale flag; its pressure is whatever the
 * engine published (null when stale), never a restored guess.
 */
export function wildlifeFieldChips(
  fields: readonly unknown[],
): readonly WildlifeFieldChip[] {
  return fields.flatMap((raw, index) => {
    const field = asRecord(raw);
    const observation = asRecord(field['wildlifeObservation']);
    if (Object.keys(observation).length === 0) return [];
    const idValue = field['fieldId'] ?? field['field_id'] ?? field['id'];
    const fieldId =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const pressure = observation['pressure'];
    const ageDays = observation['observationAgeDays'];
    const confidencePct = observation['confidencePct'];
    const birdDamagePct = observation['birdDamagePct'];
    const species = wildlifeFieldSpecies(observation['species']);
    return [
      {
        fieldId,
        pressure: typeof pressure === 'number' ? pressure : null,
        ageDays: typeof ageDays === 'number' ? ageDays : null,
        confidencePct: typeof confidencePct === 'number' ? confidencePct : null,
        stale: observation['stale'] === true,
        ...(typeof birdDamagePct === 'number' ? { birdDamagePct } : {}),
        ...(species === undefined ? {} : { species }),
      },
    ];
  });
}

/* ------------------------------------------------------------------ */
/* Crop protection drawer                                             */
/* ------------------------------------------------------------------ */

/** One desk profile joined with its field's live pressure and resistance. */
export interface ProtectionReadout {
  readonly fieldId: string;
  readonly cropId?: string;
  readonly profileId: string;
  readonly name: string;
  readonly kind: string;
  readonly acres?: number;
  /** Catalog crop value per acre, when the crop publishes a yield/price. */
  readonly cropValueCentsPerAcre?: number;
  readonly provisional: boolean;
  readonly actionThreshold: number;
  readonly maxYieldLossPct: number;
  readonly treatmentCostCentsPerAcre?: number;
  readonly treatmentEfficacy?: number;
  readonly susceptibleStages?: readonly string[];
  readonly degreeDayThreshold?: number;
  readonly leafWetnessThresholdHours?: number;
  /** Live scouted pressure, when the field observation names this profile. */
  readonly pressure?: number;
  /** Break-even pressure where preventable loss covers treatment cost. */
  readonly economicThreshold?: number;
  /** Days since the scouting read behind the pressure. */
  readonly scoutingAgeDays?: number;
  /** Crop-bound protectant window with its opening, deadline and verdict. */
  readonly protectantWindow?: {
    readonly status: 'upcoming' | 'open' | 'closed';
    readonly verdict: 'green' | 'amber' | 'red';
    readonly daysToOpen: number;
    readonly daysRemaining: number;
    readonly windowStartDay: number;
    readonly deadlineDay: number;
  };
  /** True when that live pressure carries the engine's provisional label. */
  readonly pressureProvisional?: boolean;
  /** The engine's own label word for the provisional reading. */
  readonly pressureLabel?: string;
  /** Share of degree days accrued toward the profile's threshold. */
  readonly degreeDayShare?: number;
  /** True when spraying at bloom would put foraging hives at risk. */
  readonly bloomSprayHiveRisk?: boolean;
  /** Same-mode resistance factor 0..1 persisted on the field. */
  readonly resistance?: number;
  /** Distinct spray modes applied to the field (mode-rotation meter). */
  readonly distinctModes?: number;
  /** Consecutive completed passes of the last mode. */
  readonly sameModeStreak?: number;
  /** Current factor for the last spray's mode. */
  readonly lastModeResistance?: number;
  /** The engine's next-pass preview for the same mode at full rate. */
  readonly nextSameModeFactor?: number;
  readonly nextSameModeBasis?: string;
  /** Engine spray-resistance gate and whether the current/next pass blocks. */
  readonly resistanceGate?: number;
  readonly resistanceBlocked?: boolean;
  readonly nextSameModeBlocked?: boolean;
  /** Last spray mode and day, when one is recorded. */
  readonly lastSprayMode?: string;
  readonly lastSprayDay?: number;
  /** True when the profile's stage list is known and the stand is in it. */
  readonly stageSusceptible?: boolean;
  /** Accumulated leaf-wetness hours published on the field observation. */
  readonly leafWetnessHours?: number;
}

interface DeskProfileLike {
  readonly profileId: string;
  readonly name: string;
  readonly kind: string;
  readonly actionThreshold: number;
  readonly maxYieldLossPct: number;
  readonly provisional: boolean;
  readonly treatmentCostCentsPerAcre?: number;
  readonly treatmentEfficacy?: number;
  readonly susceptibleStages?: readonly string[];
  readonly degreeDayThreshold?: number;
  readonly leafWetnessThresholdHours?: number;
}

/**
 * Joins the pest desk's per-field profiles with the field observation's live
 * pest pressure and persisted spray resistance. A field without a live
 * reading keeps `pressure` undefined, never a reconstructed number.
 */
export function protectionReadouts(
  fields: readonly unknown[],
  fieldPests: readonly {
    readonly fieldId: string;
    readonly cropId?: string;
    readonly cropValueCentsPerAcre?: number;
    readonly profiles: readonly DeskProfileLike[];
  }[],
): ProtectionReadout[] {
  const byField = new Map<string, Record<string, unknown>>();
  fields.forEach((raw, index) => {
    const field = asRecord(raw);
    const idValue = field['fieldId'] ?? field['field_id'] ?? field['id'];
    const fieldId =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    byField.set(fieldId, field);
  });
  const rows: ProtectionReadout[] = [];
  for (const entry of fieldPests) {
    const field = byField.get(entry.fieldId);
    const pest = asRecord(field?.['pestPressure']);
    const pestProfileId = pest['profileId'];
    const pressure = pest['pressure'];
    const pressureProvisional = pest['provisional'] === true;
    const pressureLabel =
      typeof pest['label'] === 'string' ? pest['label'] : undefined;
    const economicThreshold =
      typeof pest['economicThreshold'] === 'number' &&
      Number.isFinite(pest['economicThreshold'])
        ? pest['economicThreshold']
        : undefined;
    const scoutingAgeDays =
      typeof pest['scoutingAgeDays'] === 'number' &&
      Number.isFinite(pest['scoutingAgeDays'])
        ? pest['scoutingAgeDays']
        : undefined;
    const degreeDayShare = pest['degreeDayShare'];
    const protectant = asRecord(field?.['protectantWindow']);
    const pollination = asRecord(field?.['pollination']);
    const bloomSprayHiveRisk = pollination['bloomSprayHiveRisk'] === true;
    const resistance = asRecord(field?.['sprayResistance']);
    const sameMode = resistance['sameModeResistance'];
    const distinctModes =
      typeof resistance['distinctModes'] === 'number' &&
      Number.isFinite(resistance['distinctModes'])
        ? resistance['distinctModes']
        : undefined;
    const sameModeStreak =
      typeof resistance['sameModeStreak'] === 'number' &&
      Number.isFinite(resistance['sameModeStreak'])
        ? resistance['sameModeStreak']
        : undefined;
    const lastModeResistance =
      typeof resistance['lastModeResistance'] === 'number' &&
      Number.isFinite(resistance['lastModeResistance'])
        ? resistance['lastModeResistance']
        : undefined;
    const nextSameModeFactor =
      typeof resistance['nextSameModeFactor'] === 'number' &&
      Number.isFinite(resistance['nextSameModeFactor'])
        ? resistance['nextSameModeFactor']
        : undefined;
    const nextSameModeBasis =
      typeof resistance['nextSameModeBasis'] === 'string'
        ? resistance['nextSameModeBasis']
        : undefined;
    const resistanceGate =
      typeof resistance['resistanceGate'] === 'number' &&
      Number.isFinite(resistance['resistanceGate'])
        ? resistance['resistanceGate']
        : undefined;
    const lastSpray = asRecord(resistance['lastSpray']);
    const stageValue = asRecord(field?.['crop'])['stage'] ?? field?.['stage'];
    const stage = typeof stageValue === 'string' ? stageValue : undefined;
    const leafWetnessHoursValue = field?.['leafWetnessHours'];
    const leafWetnessHours =
      typeof leafWetnessHoursValue === 'number' &&
      Number.isFinite(leafWetnessHoursValue)
        ? leafWetnessHoursValue
        : undefined;
    const acres = ((): number | undefined => {
      const value = field?.['acres'];
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : undefined;
    })();
    for (const profile of entry.profiles) {
      rows.push({
        fieldId: entry.fieldId,
        ...(entry.cropId === undefined ? {} : { cropId: entry.cropId }),
        ...(entry.cropValueCentsPerAcre === undefined
          ? {}
          : { cropValueCentsPerAcre: entry.cropValueCentsPerAcre }),
        profileId: profile.profileId,
        name: profile.name,
        kind: profile.kind,
        ...(acres === undefined ? {} : { acres }),
        provisional: profile.provisional,
        actionThreshold: profile.actionThreshold,
        maxYieldLossPct: profile.maxYieldLossPct,
        ...(profile.treatmentCostCentsPerAcre === undefined
          ? {}
          : { treatmentCostCentsPerAcre: profile.treatmentCostCentsPerAcre }),
        ...(profile.treatmentEfficacy === undefined
          ? {}
          : { treatmentEfficacy: profile.treatmentEfficacy }),
        ...(profile.susceptibleStages === undefined
          ? {}
          : { susceptibleStages: profile.susceptibleStages }),
        ...(profile.degreeDayThreshold === undefined
          ? {}
          : { degreeDayThreshold: profile.degreeDayThreshold }),
        ...(profile.leafWetnessThresholdHours === undefined
          ? {}
          : {
              leafWetnessThresholdHours: profile.leafWetnessThresholdHours,
            }),
        ...(pestProfileId === profile.profileId && typeof pressure === 'number'
          ? { pressure }
          : {}),
        ...(pestProfileId === profile.profileId &&
        economicThreshold !== undefined
          ? { economicThreshold }
          : {}),
        ...(pestProfileId === profile.profileId &&
        scoutingAgeDays !== undefined
          ? { scoutingAgeDays }
          : {}),
        ...(protectant['profileId'] === profile.profileId &&
        typeof protectant['status'] === 'string' &&
        typeof protectant['verdict'] === 'string' &&
        typeof protectant['windowStartDay'] === 'number' &&
        typeof protectant['deadlineDay'] === 'number'
          ? {
              protectantWindow: {
                status: protectant['status'] as
                  | 'upcoming'
                  | 'open'
                  | 'closed',
                verdict: protectant['verdict'] as 'green' | 'amber' | 'red',
                daysToOpen:
                  typeof protectant['daysToOpen'] === 'number'
                    ? protectant['daysToOpen']
                    : 0,
                daysRemaining:
                  typeof protectant['daysRemaining'] === 'number'
                    ? protectant['daysRemaining']
                    : 0,
                windowStartDay: protectant['windowStartDay'],
                deadlineDay: protectant['deadlineDay'],
              },
            }
          : {}),
        ...(pestProfileId === profile.profileId && pressureProvisional
          ? {
              pressureProvisional: true,
              ...(pressureLabel === undefined
                ? {}
                : { pressureLabel }),
            }
          : {}),
        ...(pestProfileId === profile.profileId &&
        typeof degreeDayShare === 'number'
          ? { degreeDayShare }
          : {}),
        ...(bloomSprayHiveRisk ? { bloomSprayHiveRisk: true } : {}),
        ...(typeof sameMode === 'number' ? { resistance: sameMode } : {}),
        ...(distinctModes === undefined ? {} : { distinctModes }),
        ...(sameModeStreak === undefined ? {} : { sameModeStreak }),
        ...(lastModeResistance === undefined ? {} : { lastModeResistance }),
        ...(nextSameModeFactor === undefined ? {} : { nextSameModeFactor }),
        ...(nextSameModeBasis === undefined ? {} : { nextSameModeBasis }),
        ...(resistanceGate === undefined ? {} : { resistanceGate }),
        ...(resistance['blocked'] === true
          ? { resistanceBlocked: true }
          : {}),
        ...(resistance['nextSameModeBlocked'] === true
          ? { nextSameModeBlocked: true }
          : {}),
        ...(typeof lastSpray['modeOfAction'] === 'string'
          ? { lastSprayMode: lastSpray['modeOfAction'] }
          : {}),
        ...(typeof lastSpray['day'] === 'number'
          ? { lastSprayDay: lastSpray['day'] }
          : {}),
        ...(profile.susceptibleStages === undefined || stage === undefined
          ? {}
          : {
              stageSusceptible: profile.susceptibleStages.includes(stage),
            }),
        ...(leafWetnessHours === undefined ? {} : { leafWetnessHours }),
      });
    }
  }
  return rows;
}

export interface ProtectionOption {
  readonly id: 'spray' | 'release' | 'wait';
  readonly label: string;
  readonly costCents?: number;
  readonly costPerAcreCents?: number;
  readonly efficacyPct?: number;
  readonly resistance: string;
  readonly tone: 'danger' | 'success' | 'info';
  readonly note: string;
  /** Why this option is only provisional; shown before its cost. */
  readonly provisionalReason?: string;
}

export interface ProtectionCompareInput {
  readonly acres?: number;
  /** Catalog crop value per acre, when published, to price the untreated band. */
  readonly cropValueCentsPerAcre?: number;
  readonly treatmentCostCentsPerAcre?: number;
  readonly treatmentEfficacy?: number;
  readonly maxYieldLossPct: number;
  readonly pressure?: number;
  readonly resistance?: number;
  readonly provisional?: boolean;
  readonly release?: {
    readonly name: string;
    readonly efficacy: number;
    readonly costCentsPerAcre: number;
    readonly persistenceDays: number;
  };
}

function pct(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

/**
 * Spray versus beneficial release versus wait, from published numbers only.
 * The spray card repeats the resistance increment and the efficacy gap; the
 * release card is the resistance-safe option; wait prices the untreated band.
 */
export function protectionCompare(
  input: ProtectionCompareInput,
): readonly ProtectionOption[] {
  const acres = input.acres;
  const costPerAcre = input.treatmentCostCentsPerAcre;
  const efficacy = input.treatmentEfficacy;
  const pressure = input.pressure;
  const resistance = input.resistance ?? 0;
  const options: ProtectionOption[] = [];
  options.push({
    id: 'spray',
    label: 'Spray',
    ...(input.provisional === true
      ? {
          provisionalReason:
            'Provisional profile: the loss band is estimate/low and never settles. Treat only on a scout reading.',
        }
      : {}),
    ...(costPerAcre === undefined ? {} : { costPerAcreCents: costPerAcre }),
    ...(costPerAcre === undefined || acres === undefined
      ? {}
      : { costCents: Math.round(costPerAcre * acres) }),
    ...(efficacy === undefined ? {} : { efficacyPct: efficacy * 100 }),
    tone: 'danger',
    resistance:
      resistance > 0
        ? `same-mode resistance already ${pct(resistance)}; this pass can add more`
        : 'starts the resistance clock for this mode',
    note:
      efficacy === undefined
        ? `Up to ${pct(input.maxYieldLossPct)} loss at full pressure.`
        : `Removes ${pct(efficacy)} of the preventable loss, so ${pct(1 - efficacy)} can still arrive. ${
            pressure === undefined
              ? `Up to ${pct(input.maxYieldLossPct)} loss at full pressure.`
              : `At pressure ${Math.round(pressure * 100) / 100}, about ${pct(Math.min(1, pressure * input.maxYieldLossPct * efficacy))} of the crop is preventable (estimate).`
          }`,
  });
  if (input.release !== undefined) {
    options.push({
      id: 'release',
      label: `Release ${input.release.name}`,
      costPerAcreCents: input.release.costCentsPerAcre,
      ...(acres === undefined
        ? {}
        : { costCents: Math.round(input.release.costCentsPerAcre * acres) }),
      efficacyPct: input.release.efficacy * 100,
      tone: 'success',
      resistance: 'no resistance cost',
      note: `Suppresses the target for ${input.release.persistenceDays} day(s); re-scout before it expires.`,
    });
  }
  const untreatedLossShare =
    pressure === undefined
      ? undefined
      : Math.min(1, pressure * input.maxYieldLossPct);
  const untreatedLossCents =
    input.cropValueCentsPerAcre === undefined ||
    untreatedLossShare === undefined
      ? undefined
      : Math.round(input.cropValueCentsPerAcre * untreatedLossShare);
  options.push({
    id: 'wait',
    label: 'Wait and re-scout',
    tone: 'info',
    resistance: 'no resistance cost',
    note:
      pressure === undefined || untreatedLossShare === undefined
        ? `No cost. Untreated pressure can reach ${pct(input.maxYieldLossPct)} loss.`
        : `No cost. At pressure ${Math.round(pressure * 100) / 100}, untreated loss can reach ${pct(untreatedLossShare)} (estimate)${
            untreatedLossCents === undefined
              ? ''
              : `, about $${Math.round(untreatedLossCents / 100).toLocaleString('en-US')}/ac at catalog crop value`
          }.`,
  });
  return options;
}

/** One plain-language line naming the efficacy limit of any treatment. */
export function efficacyHonesty(efficacy: number | undefined): string {
  if (efficacy === undefined) {
    return 'Treated does not mean safe: the published efficacy for this product is not in this view.';
  }
  return `Treated does not mean safe: efficacy ${pct(efficacy)} means about ${Math.round((1 - efficacy) * 100)} of every 100 of the preventable loss can still arrive.`;
}

export interface PlantBackGate {
  readonly elapsedDays?: number;
  readonly requiredDays?: number;
  readonly open?: boolean;
  readonly text: string;
}

/**
 * Plant-back gate from the engine's label-gate inputs. When the engine has not
 * published an applied day or a required interval the text says so instead of
 * assuming the field is clear.
 */
export function plantBackGate(source: unknown): PlantBackGate {
  const record = asRecord(source);
  const values = scalarFields(record);
  const elapsedDays = numberField(values, /plant.?back.?elapsed/i);
  const requiredDays = numberField(values, /plant.?back.?required/i);
  if (elapsedDays !== undefined && requiredDays !== undefined) {
    const open = elapsedDays >= requiredDays;
    return {
      elapsedDays,
      requiredDays,
      open,
      text: open
        ? `Plant-back ${elapsedDays} of ${requiredDays} day(s) - open.`
        : `Plant-back ${elapsedDays} of ${requiredDays} day(s) - wait ${Math.ceil(requiredDays - elapsedDays)} more.`,
    };
  }
  if (requiredDays !== undefined) {
    return {
      requiredDays,
      text: `Plant-back ${requiredDays} day(s) required; the applied day is not published.`,
    };
  }
  return {
    text: 'Plant-back not published - no labeled application is recorded on this field.',
  };
}

/* ------------------------------------------------------------------ */
/* Weed screen                                                        */
/* ------------------------------------------------------------------ */

export interface WeedScreenRow {
  readonly fieldId: string;
  readonly stage?: string;
  readonly pressure?: number;
  /** Persisted seedbank, published only inside the weed alert. */
  readonly persistedSeedbank?: number;
  /** One-season advisory projection, never a settlement input. */
  readonly projectedSeedbank?: number;
  readonly forecastLabel?: string;
  readonly carryover?: number;
  readonly resistance?: number;
  /** Weed-pass records linked to the field. */
  readonly passes: number;
  readonly notes: readonly string[];
}

const WEED_STAGES = ['small', 'medium', 'large'] as const;

/** Ladder position of a weed stage, 0-based; undefined when unknown. */
export function weedStageStep(stage: string | undefined): number | undefined {
  if (stage === undefined) return undefined;
  const index = WEED_STAGES.indexOf(stage as (typeof WEED_STAGES)[number]);
  return index < 0 ? undefined : index;
}

/**
 * One weed row per field from the field stage band and the weed alerts. The
 * raw seedbank is never reconstructed: it is shown only when the engine alert
 * publishes it, with the advisory projection kept separate from persisted
 * state. Carryover and resistance keep their own persisted labels.
 */
export function weedScreens(
  fields: readonly unknown[],
  alerts: readonly unknown[],
  records: readonly EntityRecordView[] = [],
): WeedScreenRow[] {
  const rows: WeedScreenRow[] = [];
  fields.forEach((raw, index) => {
    const field = asRecord(raw);
    const idValue = field['fieldId'] ?? field['field_id'] ?? field['id'];
    const fieldId =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const stage =
      typeof field['weedStage'] === 'string' ? field['weedStage'] : undefined;
    const pressure =
      typeof field['weedPressure'] === 'number'
        ? field['weedPressure']
        : undefined;
    const weedRisk = asRecord(field['weedRisk']);
    const projection = Array.isArray(weedRisk['projection'])
      ? weedRisk['projection'].filter(
          (entry): entry is number => typeof entry === 'number',
        )
      : [];
    let persistedSeedbank: number | undefined =
      typeof weedRisk['seedbank'] === 'number' ? weedRisk['seedbank'] : undefined;
    let projectedSeedbank: number | undefined =
      projection.length === 0 ? undefined : projection[projection.length - 1];
    let forecastLabel: string | undefined =
      projection.length === 0
        ? undefined
        : `${projection.length}-season seedbank projection`;
    let carryover: number | undefined =
      typeof weedRisk['carryover'] === 'number'
        ? weedRisk['carryover']
        : undefined;
    let resistance: number | undefined =
      typeof weedRisk['resistance'] === 'number'
        ? weedRisk['resistance']
        : undefined;
    const notes: string[] = [];
    if (projection.length > 0) {
      notes.push(`${projection.length}-season projection`);
    }
    for (const alertRaw of alerts) {
      const alert = asRecord(alertRaw);
      const data = asRecord(alert['data']);
      if (data['fieldId'] !== fieldId) continue;
      const alertId = typeof alert['id'] === 'string' ? alert['id'] : '';
      if (alertId.startsWith('weed_projection:')) {
        if (typeof data['persistedSeedbank'] === 'number') {
          persistedSeedbank ??= data['persistedSeedbank'];
        }
        if (typeof data['projectedSeedbank'] === 'number') {
          projectedSeedbank ??= data['projectedSeedbank'];
        }
        if (typeof data['forecastLabel'] === 'string') {
          forecastLabel ??= data['forecastLabel'];
        }
        if (typeof data['projectionSeasons'] === 'number') {
          notes.push(`${data['projectionSeasons']}-season projection`);
        }
      } else if (alertId.endsWith(':carryover')) {
        if (typeof data['carryover'] === 'number') {
          carryover ??= data['carryover'];
        }
      } else if (alertId.endsWith(':resistance')) {
        if (typeof data['resistance'] === 'number') {
          resistance ??= data['resistance'];
        }
      }
    }
    const passes = records.filter(
      (record) =>
        /weed/i.test(record.kind) &&
        (record.fields?.['fieldId'] === fieldId ||
          record.fields?.['field_id'] === fieldId ||
          record.links?.includes(fieldId) === true),
    ).length;
    if (
      stage === undefined &&
      pressure === undefined &&
      persistedSeedbank === undefined &&
      carryover === undefined &&
      resistance === undefined &&
      passes === 0
    ) {
      return;
    }
    rows.push({
      fieldId,
      ...(stage === undefined ? {} : { stage }),
      ...(pressure === undefined ? {} : { pressure }),
      ...(persistedSeedbank === undefined ? {} : { persistedSeedbank }),
      ...(projectedSeedbank === undefined ? {} : { projectedSeedbank }),
      ...(forecastLabel === undefined ? {} : { forecastLabel }),
      ...(carryover === undefined ? {} : { carryover }),
      ...(resistance === undefined ? {} : { resistance }),
      passes,
      notes,
    });
  });
  return rows;
}
