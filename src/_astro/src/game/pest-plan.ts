import type { EntityRecordView } from '@/api/types.ts';
import { asRecord } from './format';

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
  const buckets = new Map<PestGroupKind, PestGroupRecord[]>();
  for (const record of records) {
    const kind = groupKindFor(record.kind);
    if (kind === undefined) continue;
    const entry: PestGroupRecord = {
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      fields: scalarFields(record.fields),
    };
    buckets.set(kind, [...(buckets.get(kind) ?? []), entry]);
  }
  return PEST_GROUP_KINDS.filter((kind) => buckets.has(kind)).map((kind) => ({
    kind,
    records: buckets.get(kind) ?? [],
  }));
}

export type ThresholdState = 'above' | 'near' | 'below' | 'unknown';

export interface ThresholdStatus {
  readonly pressure?: number;
  readonly threshold?: number;
  readonly ratio?: number;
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
    status,
    text: `Pressure ${shown(pressure)} is ${status} threshold ${shown(threshold)}`,
  };
}

export interface ResistanceRisk {
  readonly target: string;
  readonly modes: readonly string[];
  readonly count: number;
  readonly warn: boolean;
  readonly text: string;
}

const TARGET_KEY = /target|pest|problem|species|disease|weed/i;
const MODE_KEY = /mode|moa|chemistry|chemical|group|active.?ingredient/i;

function modesByTarget(
  entries: readonly { id: string; label?: string; fields: ScalarFields }[],
): Map<string, Set<string>> {
  const modes = new Map<string, Set<string>>();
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
    const set = modes.get(name) ?? new Set<string>();
    set.add(mode);
    modes.set(name, set);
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
  return [...modesByTarget(entries).entries()]
    .map(([target, modes]) => {
      const list = [...modes];
      const warn = list.length >= 2;
      return {
        target,
        modes: list,
        count: list.length,
        warn,
        text: warn
          ? `${list.length} treatment modes used against ${target} - rotate chemistry to slow resistance`
          : `${list.length} treatment mode used against ${target}`,
      };
    })
    .sort(
      (left, right) =>
        right.count - left.count || left.target.localeCompare(right.target),
    );
}

export type ResistanceBand = 'low' | 'watch' | 'high';

export interface ResistanceModeCount {
  readonly mode: string;
  readonly count: number;
  readonly lastDay?: number;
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
    Map<string, { count: number; lastDay?: number }>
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
    const modes =
      targets.get(target) ??
      new Map<string, { count: number; lastDay?: number }>();
    const entry = modes.get(mode) ?? { count: 0 };
    entry.count += 1;
    if (
      day !== undefined &&
      (entry.lastDay === undefined || day > entry.lastDay)
    ) {
      entry.lastDay = day;
    }
    modes.set(mode, entry);
    targets.set(target, modes);
  }
  return [...targets.entries()]
    .map(([target, counts]) => {
      const modes = [...counts.entries()]
        .map(([mode, info]) => ({
          mode,
          count: info.count,
          ...(info.lastDay === undefined ? {} : { lastDay: info.lastDay }),
        }))
        .sort(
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
    })
    .sort(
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
      };
    });
}

export interface WildlifeControlRow {
  readonly id: string;
  readonly control: string;
  readonly efficacy?: number;
  readonly daysLeft?: number;
  readonly habituated?: boolean;
  readonly damageCents?: number;
  readonly damageShare?: number;
  readonly cap?: number;
}

export interface WildlifeControlSummary {
  readonly rows: readonly WildlifeControlRow[];
  readonly used: number;
  readonly cap?: number;
  readonly text: string;
}

const WILDLIFE_KIND = /wildlife|control|trap|depredat/i;
const CONTROL_KIND = /control|trap/i;

/** Wildlife rows plus an installed-control cap summary such as `3 of 4`. */
export function wildlifeControls(
  records: readonly EntityRecordView[],
): WildlifeControlSummary {
  const rows: WildlifeControlRow[] = [];
  let cap: number | undefined;
  for (const record of records) {
    if (!WILDLIFE_KIND.test(record.kind)) continue;
    const fields = scalarFields(record.fields);
    const reportedCap = numberField(fields, /cap|max.?controls?|limit/i);
    if (reportedCap !== undefined) {
      cap = cap === undefined ? reportedCap : Math.max(cap, reportedCap);
    }
    const control = stringField(
      fields,
      /^(control|controlId|control_id|controlName|control_name|name|type|kind)$/i,
    );
    if (control === undefined && !CONTROL_KIND.test(record.kind)) continue;
    const expiresDay = numberField(fields, /expires|expiry|until.?day/i);
    const today = numberField(fields, /current.?day|today/i);
    const reportedDaysLeft = numberField(
      fields,
      /days.?left|days.?remaining|remaining.?days/i,
    );
    const daysLeft =
      reportedDaysLeft ??
      (expiresDay !== undefined && today !== undefined
        ? Math.max(0, expiresDay - today)
        : undefined);
    const efficacy = numberField(fields, /efficacy|effectiveness/i);
    const habituation = numberField(fields, /habituat/i);
    const habituated =
      booleanField(fields, /habituat/i) ??
      (habituation === undefined ? undefined : habituation > 0);
    const damageCents = numberField(
      fields,
      /damage.?cents|loss.?cents|damage.?cost/i,
    );
    const damageShare = numberField(fields, /damage.?share|share|pct/i);
    rows.push({
      id: record.id,
      control: control ?? record.label ?? record.kind,
      ...(efficacy === undefined ? {} : { efficacy }),
      ...(daysLeft === undefined ? {} : { daysLeft }),
      ...(habituated === undefined ? {} : { habituated }),
      ...(damageCents === undefined ? {} : { damageCents }),
      ...(damageShare === undefined ? {} : { damageShare }),
      ...(reportedCap === undefined ? {} : { cap: reportedCap }),
    });
  }
  const used = rows.length;
  return {
    rows,
    used,
    ...(cap === undefined ? {} : { cap }),
    text: cap === undefined ? String(used) : `${used} of ${cap}`,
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
