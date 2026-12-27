import { isDefined, sortBy } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Water plan]]
const LITRES_PER_ACRE_MM = 4_046.8564224;
const LITRES_PER_ML = 1_000_000;

type Scalar = string | number | boolean;
type Entry = readonly [string, Scalar];

function entriesOf(record: Record<string, unknown>): Entry[] {
  const entries: Entry[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      entries.push([key, value]);
    }
  }
  return entries;
}

function numeric(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function round(value: number, places = 2): number {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function numberMatching(
  entries: readonly Entry[],
  ...patterns: readonly RegExp[]
): number | undefined {
  for (const pattern of patterns) {
    for (const [key, value] of entries) {
      const number = numeric(value);
      if (number !== undefined && pattern.test(key)) return number;
    }
  }
  return undefined;
}

function numberEntryMatching(
  entries: readonly Entry[],
  ...patterns: readonly RegExp[]
): readonly [string, number] | undefined {
  for (const pattern of patterns) {
    for (const [key, value] of entries) {
      const number = numeric(value);
      if (number !== undefined && pattern.test(key)) return [key, number];
    }
  }
  return undefined;
}

function textMatching(
  entries: readonly Entry[],
  pattern: RegExp,
): string | undefined {
  for (const [key, value] of entries) {
    if (pattern.test(key) && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

function truthy(value: Scalar): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value > 0;
  return (
    value.trim().length > 0 && !/^(false|no|none|0|ok|normal)$/i.test(value)
  );
}

export type WaterSourceKind = 'well' | 'river' | 'pivot';

export interface WaterSourceRow {
  readonly id: string;
  /** Player-facing name the record carries, when it has one. */
  readonly label?: string;
  readonly kind: WaterSourceKind;
  readonly lpm?: number;
  readonly annualMl?: number;
  readonly reliabilityPct?: number;
  readonly centsPerKwh?: number;
  readonly status?: string;
  readonly acres?: number;
  readonly expiryYear?: number;
}

export function waterSources(
  records: readonly EntityRecordView[],
): WaterSourceRow[] {
  const rows = new Map<string, WaterSourceRow>();
  for (const record of records) {
    const fields = asRecord(record.fields);
    const entries = entriesOf(fields);
    const sourceType =
      typeof fields['sourceType'] === 'string'
        ? fields['sourceType'].toLowerCase()
        : '';
    const equipment =
      typeof fields['equipmentId'] === 'string' ? fields['equipmentId'] : '';
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''} ${sourceType} ${equipment}`.toLowerCase();
    const kind: WaterSourceKind | undefined = /pivot/.test(hay)
      ? 'pivot'
      : /well|pump|ground/.test(hay)
        ? 'well'
        : /river|surface|ditch|pond|creek|stream|canal|reclaim/.test(hay)
          ? 'river'
          : undefined;
    if (kind === undefined) continue;

    const lpm = numberMatching(entries, /lpm/i);
    const annualMl = numberMatching(
      entries,
      /annual.*ml|ml.*annual/i,
      /allocation.*ml|ml.*allocation/i,
      /limit.*ml|ml.*limit/i,
      /rights?.*ml/i,
    );
    const reliabilityEntry = numberEntryMatching(entries, /reliab/i);
    const reliabilityPct =
      reliabilityEntry === undefined
        ? undefined
        : /pct|percent/i.test(reliabilityEntry[0]) || reliabilityEntry[1] > 1
          ? reliabilityEntry[1]
          : round(reliabilityEntry[1] * 100);
    const centsPerKwh = numberMatching(
      entries,
      /(cents|cost|price).*kwh|kwh.*(cents|cost|price)/i,
      /energy.*(cents|cost)/i,
    );
    const failed = entries.some(
      ([key, value]) =>
        /fail|out.?of.?service|down|clogged|broken/i.test(key) && truthy(value),
    );
    const status = failed ? 'failed' : textMatching(entries, /status|state/i);
    const acres = numberMatching(entries, /acres?/i);
    const expiryYear = numberMatching(
      entries,
      /expir.*(year|index)|(year|index).*expir/i,
      /expir/i,
    );

    const row: WaterSourceRow = {
      id: record.id,
      kind,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(lpm === undefined ? {} : { lpm }),
      ...(annualMl === undefined ? {} : { annualMl }),
      ...(reliabilityPct === undefined ? {} : { reliabilityPct }),
      ...(centsPerKwh === undefined ? {} : { centsPerKwh }),
      ...(status === undefined ? {} : { status }),
      ...(acres === undefined ? {} : { acres }),
      ...(expiryYear === undefined ? {} : { expiryYear }),
    };
    const existing = rows.get(record.id);
    rows.set(record.id, existing === undefined ? row : { ...row, ...existing });
  }
  return [...rows.values()];
}

export interface CapacityStatus {
  readonly usedMl?: number;
  readonly limitMl?: number;
  readonly usedPct?: number;
  readonly leftMl?: number;
}

export function capacityStatus(entries: readonly unknown[]): CapacityStatus {
  let used = 0;
  let limit = 0;
  let remaining = 0;
  let hasUsed = false;
  let hasLimit = false;
  let hasRemaining = false;

  const visit = (value: unknown, depth: number): void => {
    if (depth > 3) return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    const record = asRecord(value);
    for (const [key, entry] of Object.entries(record)) {
      if (typeof entry === 'object' && entry !== null) {
        visit(entry, depth + 1);
        continue;
      }
      const number = numeric(entry);
      if (number === undefined || number < 0 || !/ml|megalit/i.test(key)) {
        continue;
      }
      if (/used/i.test(key)) {
        used += number;
        hasUsed = true;
      } else if (/remaining|left/i.test(key)) {
        remaining += number;
        hasRemaining = true;
      } else if (/limit|capacity/i.test(key)) {
        limit += number;
        hasLimit = true;
      }
    }
  };
  for (const entry of entries) visit(entry, 0);

  const usedPct =
    hasUsed && hasLimit && limit > 0
      ? round((used / limit) * 100, 1)
      : undefined;
  const leftMl = hasRemaining
    ? round(remaining)
    : hasUsed && hasLimit
      ? round(Math.max(0, limit - used))
      : undefined;
  return {
    ...(hasUsed ? { usedMl: round(used) } : {}),
    ...(hasLimit ? { limitMl: round(limit) } : {}),
    ...(usedPct === undefined ? {} : { usedPct }),
    ...(leftMl === undefined ? {} : { leftMl }),
  };
}

export interface IrrigationSettlementRow {
  readonly fieldId: string;
  readonly events: number;
  readonly volumeMl: number;
  readonly energyKwh: number;
  readonly costCents: number;
  readonly lastDay?: number;
  readonly lastWastedMm?: number;
}

/**
 * Settled irrigation for the crop year, one row per field that publishes the
 * engine's event totals. The values are engine-settled; nothing here is
 * re-derived from the pass estimate.
 */
export function irrigationSettlement(
  fields: readonly unknown[],
): IrrigationSettlementRow[] {
  const rows: IrrigationSettlementRow[] = [];
  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const irrigation = asRecord(asRecord(record['waterBudget'])['irrigation']);
    if (Object.keys(irrigation).length === 0) return;
    const fieldId =
      typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `field-${index + 1}`;
    const last = asRecord(irrigation['last']);
    const lastDay = numeric(last['day']);
    const lastWastedMm = numeric(last['wastedWaterMm']);
    rows.push({
      fieldId,
      events: numeric(irrigation['events']) ?? 0,
      volumeMl: numeric(irrigation['volumeMl']) ?? 0,
      energyKwh: numeric(irrigation['energyKwh']) ?? 0,
      costCents: numeric(irrigation['costCents']) ?? 0,
      ...(lastDay === undefined ? {} : { lastDay }),
      ...(lastWastedMm === undefined ? {} : { lastWastedMm }),
    });
  });
  return rows;
}

export interface IrrigationEstimateInput {
  readonly mm?: number;
  readonly acres?: number;
  readonly lpm?: number;
  readonly kwhPerMl?: number;
  readonly centsPerKwh?: number;
}

export interface IrrigationEstimate {
  readonly litres?: number;
  readonly hours?: number;
  readonly kwh?: number;
  readonly costCents?: number;
}

export function irrigationEstimate(
  input: IrrigationEstimateInput,
): IrrigationEstimate {
  const mm = input.mm !== undefined && input.mm >= 0 ? input.mm : undefined;
  const acres =
    input.acres !== undefined && input.acres >= 0 ? input.acres : undefined;
  const litres =
    mm === undefined || acres === undefined
      ? undefined
      : mm * acres * LITRES_PER_ACRE_MM;
  const lpm = input.lpm !== undefined && input.lpm > 0 ? input.lpm : undefined;
  const hours =
    litres === undefined || lpm === undefined ? undefined : litres / (lpm * 60);
  const kwhPerMl =
    input.kwhPerMl !== undefined && input.kwhPerMl >= 0
      ? input.kwhPerMl
      : undefined;
  const kwh =
    litres === undefined || kwhPerMl === undefined
      ? undefined
      : (litres / LITRES_PER_ML) * kwhPerMl;
  const centsPerKwh =
    input.centsPerKwh !== undefined && input.centsPerKwh >= 0
      ? input.centsPerKwh
      : undefined;
  const costCents =
    kwh === undefined || centsPerKwh === undefined
      ? undefined
      : Math.round(kwh * centsPerKwh);
  return {
    ...(litres === undefined ? {} : { litres }),
    ...(hours === undefined ? {} : { hours }),
    ...(kwh === undefined ? {} : { kwh }),
    ...(costCents === undefined ? {} : { costCents }),
  };
}

export interface StageWindow {
  readonly stage?: string;
  readonly windowDays?: number;
  readonly note?: string;
  /** Peak-window multiplier the engine applies to this stage. */
  readonly weight?: number;
  readonly inPeakWindow?: boolean;
  readonly peakStages?: readonly string[];
}

export function stageWindow(field: unknown): StageWindow {
  const record = asRecord(field);
  const crop = asRecord(record['crop']);
  const budget = asRecord(record['waterBudget']);
  const stageCandidate =
    record['stage'] ??
    record['growthStage'] ??
    record['cropStage'] ??
    crop['stage'];
  const stage =
    typeof stageCandidate === 'string' && stageCandidate.length > 0
      ? stageCandidate
      : undefined;
  const entries = entriesOf(record);
  const windowDays =
    numberMatching(
      entries,
      /window.*days|days.*window|stage.*days|days.*stage|days.?to.?next/i,
    ) ??
    numberMatching(
      entriesOf(crop),
      /window.*days|days.*window|stage.*days|days.*stage/i,
    ) ??
    numberMatching(entriesOf(budget), /window.*days|days.*window/i);

  const advice = asRecord(
    record['irrigationWindowAdvice'] ?? budget['irrigationWindowAdvice'],
  );
  const weight = numeric(advice['weight']);
  const inPeak =
    typeof advice['inPeakWindow'] === 'boolean'
      ? advice['inPeakWindow']
      : undefined;
  const peakStages = Array.isArray(advice['peakStages'])
    ? advice['peakStages'].filter(
        (entry): entry is string => typeof entry === 'string',
      )
    : [];
  const note =
    weight === undefined && inPeak === undefined
      ? undefined
      : [
          inPeak === true
            ? 'In peak water window'
            : 'Outside peak water window',
          weight === undefined ? undefined : `stage weight ${weight}`,
          peakStages.length === 0
            ? undefined
            : `peak: ${peakStages.join(', ')}`,
        ]
          .filter(isDefined)
          .join(' · ');

  return {
    ...(stage === undefined ? {} : { stage }),
    ...(windowDays === undefined ? {} : { windowDays }),
    ...(note === undefined ? {} : { note }),
    ...(weight === undefined ? {} : { weight }),
    ...(inPeak === undefined ? {} : { inPeakWindow: inPeak }),
    ...(peakStages.length === 0 ? {} : { peakStages }),
  };
}

export interface WinterisationRow {
  readonly id: string;
  /** Player-facing name the record carries, when it has one. */
  readonly label?: string;
  readonly dueDay?: number;
  readonly daysLeft?: number;
  readonly status?: string;
}

export interface WinterisationStatus {
  readonly rows: readonly WinterisationRow[];
  readonly burst: boolean;
  readonly warning?: string;
}

export function winterisation(
  records: readonly EntityRecordView[],
): WinterisationStatus {
  const rows: WinterisationRow[] = [];
  let burst = false;
  let burstId: string | undefined;
  let repairCostCents: number | undefined;

  for (const record of records) {
    const fields = asRecord(record.fields);
    const entries = entriesOf(fields);
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    const winterish =
      /winter|frost|freeze|burst|pipe|snow/.test(hay) ||
      entries.some(([key]) => /winter|frost|freeze|burst|pipe/i.test(key));
    if (!winterish) continue;

    const dueDay = numberMatching(entries, /due.*day|deadline/i, /due/i);
    const daysLeft = numberMatching(
      entries,
      /days.?left|days.?until|remaining.*day|days.?remaining/i,
    );
    const status =
      textMatching(entries, /status|state|condition/i) ??
      (fields['winterised'] === true
        ? 'winterised'
        : fields['winterised'] === false
          ? 'not winterised'
          : undefined);
    if (
      dueDay !== undefined ||
      daysLeft !== undefined ||
      status !== undefined
    ) {
      rows.push({
        id: record.id,
        ...(record.label === undefined ? {} : { label: record.label }),
        ...(dueDay === undefined ? {} : { dueDay }),
        ...(daysLeft === undefined ? {} : { daysLeft }),
        ...(status === undefined ? {} : { status }),
      });
    }

    const burstEntry = entries.find(
      ([key, value]) => /burst|repair/i.test(key) && truthy(value),
    );
    if (burstEntry !== undefined) {
      burst = true;
      burstId ??= record.label ?? record.id;
      repairCostCents ??= numberMatching(
        entries,
        /repair.*cost|cost.*repair|burst.*cost/i,
      );
    }
  }

  const warning = burst
    ? `Burst pipe flagged${burstId === undefined ? '' : ` on ${burstId}`}${
        repairCostCents === undefined
          ? ''
          : ` · repair ${money(repairCostCents)}`
      }; irrigation may be blocked until repaired.`
    : undefined;
  return {
    rows,
    burst,
    ...(warning === undefined ? {} : { warning }),
  };
}

export type DroughtTone = 'success' | 'warning' | 'danger' | 'muted';

export interface DroughtBand {
  readonly pctOfNormal?: number;
  readonly source?: string;
  readonly tone: DroughtTone;
  /** Plain-language band word: Normal / Moderate drought / Severe drought. */
  readonly label?: string;
}

function findNumber(
  value: unknown,
  patterns: readonly RegExp[],
  depth = 0,
): { readonly key: string; readonly value: number } | undefined {
  if (depth > 3) return undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findNumber(item, patterns, depth + 1);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  const record = asRecord(value);
  for (const [key, entry] of Object.entries(record)) {
    if (typeof entry === 'object' && entry !== null) {
      const found = findNumber(entry, patterns, depth + 1);
      if (found !== undefined) return found;
    }
    const number = numeric(entry);
    if (number !== undefined && patterns.some((pattern) => pattern.test(key))) {
      return { key, value: number };
    }
  }
  return undefined;
}

function entityIdOf(record: Record<string, unknown>, fallback: string): string {
  for (const key of ['id', 'fieldId', 'field_id']) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return fallback;
}

export interface RightRenewalRow {
  readonly id: string;
  readonly rightId?: string;
  readonly acres?: number;
  readonly expiresYear?: number;
  readonly expiresDay?: number;
  readonly daysLeft?: number;
  readonly remainingMl?: number;
  readonly renewalFeeCents?: number;
}

/**
 * Renewal facts for water-right records. Every optional value is read from a
 * field the record actually reports; a right with no renewal data is omitted.
 */
export function rightRenewal(
  records: readonly EntityRecordView[],
): RightRenewalRow[] {
  const rows = new Map<string, RightRenewalRow>();
  for (const record of records) {
    const fields = asRecord(record.fields);
    const entries = entriesOf(fields);
    const hay = `${record.kind} ${record.id} ${record.label ?? ''}`;
    const rightish =
      /right|permit|licen[cs]e/i.test(hay) ||
      entries.some(([key]) =>
        /right|permit|licen[cs]e|allocation|expir|renew/i.test(key),
      );
    if (!rightish) continue;

    const rightId =
      textMatching(entries, /^(water)?_?right_?id$/i) ??
      textMatching(entries, /right.*id|permit.*id|licen[cs]e.*id/i);
    const acres = numberMatching(entries, /acres?/i);
    const expiresYear = numberMatching(
      entries,
      /expir(?:es|y|ation)?.*(year|index)/i,
    );
    const expiresDay = numberMatching(entries, /expir(?:es|y|ation)?.*day/i);
    const daysLeft = numberMatching(
      entries,
      /days?.?(left|until|remaining)|remaining.*days?/i,
    );
    const remainingMl = numberMatching(
      entries,
      /remaining.*ml|ml.*remaining|left.*ml|ml.*left/i,
    );
    const limitMl = numberMatching(
      entries,
      /annual.*(limit|ml)|allocation.*ml|ml.*allocation|rights?.*ml/i,
    );
    const usedMl = numberMatching(entries, /used.*ml|ml.*used/i);
    const remaining =
      remainingMl ??
      (limitMl === undefined || usedMl === undefined
        ? undefined
        : round(Math.max(0, limitMl - usedMl)));
    const renewalFeeCents = numberMatching(
      entries,
      /renew.*(fee|cost|cents|price)|(fee|cost|price).*renew/i,
      /permit.*(fee|cost)|(fee|cost).*permit/i,
    );

    const hasValue =
      rightId !== undefined ||
      acres !== undefined ||
      expiresYear !== undefined ||
      expiresDay !== undefined ||
      daysLeft !== undefined ||
      remaining !== undefined ||
      renewalFeeCents !== undefined;
    if (!hasValue) continue;

    const row: RightRenewalRow = {
      id: record.id,
      ...(rightId === undefined ? {} : { rightId }),
      ...(acres === undefined ? {} : { acres }),
      ...(expiresYear === undefined ? {} : { expiresYear }),
      ...(expiresDay === undefined ? {} : { expiresDay }),
      ...(daysLeft === undefined ? {} : { daysLeft }),
      ...(remaining === undefined ? {} : { remainingMl: remaining }),
      ...(renewalFeeCents === undefined ? {} : { renewalFeeCents }),
    };
    const existing = rows.get(record.id);
    rows.set(record.id, existing === undefined ? row : { ...row, ...existing });
  }
  return [...rows.values()];
}

export interface RightExpiryNotice {
  readonly label: string;
  readonly tone: 'expired' | 'due' | 'future';
}

/**
 * Expiry wording for one right from its published expiry year and the session
 * year. The engine keeps a right valid through its expiry year and stops it
 * the year after, so the wording never claims a day count it does not have.
 */
export function rightExpiryNotice(
  expiryYear: number | undefined,
  yearIndex: number,
): RightExpiryNotice | undefined {
  if (expiryYear === undefined) return undefined;
  if (expiryYear < yearIndex) return { label: 'expired', tone: 'expired' };
  if (expiryYear === yearIndex) {
    return { label: 'expires this year', tone: 'due' };
  }
  const years = expiryYear - yearIndex;
  return {
    label: `${years} year${years === 1 ? '' : 's'} left`,
    tone: 'future',
  };
}

export interface StockWaterRow {
  readonly herdId: string;
  readonly head?: number;
  readonly waterReserveL?: number;
  readonly waterDaysRemaining?: number;
  readonly frozenWaterFraction?: number;
  /** Number-plus-word frozen share, e.g. "40% · half frozen". */
  readonly frozenShareText?: string;
  readonly troughSpaces?: number;
  readonly flowLpm?: number;
  readonly heated?: boolean;
  readonly qualityScore?: number | null;
  /** Freeze verdict: heated, unheated, or no trough record. */
  readonly freezeState: 'heated' | 'unheated' | 'not reported';
}

function frozenShareWord(fraction: number): string {
  if (fraction <= 0) return 'none frozen';
  if (fraction < 0.25) return 'light freeze';
  if (fraction < 0.6) return 'half frozen';
  return 'mostly frozen';
}

/**
 * Stock-water trough rows from the herd observation's nutrition block: each
 * herd's trough spaces, flow, heater status and frozen share. Every value is
 * read from the published observation; an absent record stays absent.
 */
export function stockWaterRows(herds: readonly unknown[]): StockWaterRow[] {
  const rows: StockWaterRow[] = [];
  for (const raw of herds) {
    const herd = asRecord(raw);
    const herdId =
      typeof herd['id'] === 'string' && herd['id'].length > 0
        ? herd['id']
        : undefined;
    if (herdId === undefined) continue;
    const nutrition = asRecord(herd['nutrition']);
    if (Object.keys(nutrition).length === 0) continue;
    const water = asRecord(nutrition['waterQuality']);
    const head = numeric(herd['head']);
    const waterReserveL = numeric(nutrition['waterReserveL']);
    const waterDaysRemaining = numeric(nutrition['waterDaysRemaining']);
    const frozen = numeric(nutrition['frozenWaterFraction']);
    const troughSpaces = numeric(water['troughSpaces']);
    const flowLpm = numeric(water['flowLpm']);
    const heated =
      typeof water['heated'] === 'boolean' ? water['heated'] : undefined;
    const qualityScore = numeric(water['qualityScore']);
    const freezeState: StockWaterRow['freezeState'] =
      troughSpaces === undefined && heated === undefined
        ? 'not reported'
        : heated === true
          ? 'heated'
          : 'unheated';
    rows.push({
      herdId,
      ...(head === undefined ? {} : { head }),
      ...(waterReserveL === undefined ? {} : { waterReserveL }),
      ...(waterDaysRemaining === undefined ? {} : { waterDaysRemaining }),
      ...(frozen === undefined ? {} : { frozenWaterFraction: frozen }),
      ...(frozen === undefined
        ? {}
        : {
            frozenShareText: `${Math.round(frozen * 100)}% · ${frozenShareWord(frozen)}`,
          }),
      ...(troughSpaces === undefined ? {} : { troughSpaces }),
      ...(flowLpm === undefined ? {} : { flowLpm }),
      ...(heated === undefined ? {} : { heated }),
      ...(qualityScore === undefined ? {} : { qualityScore }),
      freezeState,
    });
  }
  return rows;
}

export interface WinterisationChecklistRow {
  readonly id: string;
  readonly item: string;
  readonly done: boolean;
}

export interface WinterisationRepairWindow {
  readonly daysLeft?: number;
  readonly burstCostCents?: number;
}

export interface WinterisationChecklist {
  readonly rows: readonly WinterisationChecklistRow[];
  readonly repairWindow?: WinterisationRepairWindow;
}

const CHECKLIST_KEY = /winter|drain|purge|insulat|blowout/i;

const CHECKLIST_NON_FLAG_KEY =
  /year|day|date|index|cost|cents|price|deadline|due|acres?|pct|percent|rate|window/i;

function checklistDone(key: string, value: Scalar): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined;
    if (CHECKLIST_NON_FLAG_KEY.test(key)) return undefined;
    return value === 0 ? false : value === 1 ? true : undefined;
  }
  const text = value.trim();
  if (text.length === 0) return undefined;
  if (
    /^(true|yes|done|complete|completed|ok|pass|passed|installed|winterised)\b/i.test(
      text,
    )
  ) {
    return true;
  }
  if (
    /^(false|no|none|0|not|pending|incomplete|todo|open|overdue|due|missing|failed)\b/i.test(
      text,
    )
  ) {
    return false;
  }
  return undefined;
}

/**
 * Boolean-ish winterisation items reported per field, plus the burst repair
 * window when a field publishes one. Non-boolean numbers (year indexes, days)
 * are never read as "done".
 */
export function winterisationChecklist(
  fields: readonly unknown[],
): WinterisationChecklist {
  const rows: WinterisationChecklistRow[] = [];
  let daysLeft: number | undefined;
  let burstCostCents: number | undefined;

  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const id = entityIdOf(record, `field-${index + 1}`);
    const entries = entriesOf(record);
    const visit = (source: Record<string, unknown>, depth: number): void => {
      for (const [key, value] of Object.entries(source)) {
        if (CHECKLIST_KEY.test(key)) {
          const done =
            typeof value === 'string' ||
            typeof value === 'number' ||
            typeof value === 'boolean'
              ? checklistDone(key, value)
              : undefined;
          if (done !== undefined) rows.push({ id, item: key, done });
        }
        if (depth >= 1 || typeof value !== 'object' || value === null) {
          continue;
        }
        visit(asRecord(value), depth + 1);
      }
    };
    visit(record, 0);
    const repair = asRecord(record['repairWindow'] ?? record['burstRepair']);
    daysLeft ??=
      numberMatching(entriesOf(repair), /days?/i) ??
      numberMatching(
        entries,
        /(repair|burst).*(days?Left|days?Remaining|windowDays)|(days?Left|days?Remaining|windowDays).*(repair|burst)/i,
        /repair.?window.*days?|days?.*repair.?window/i,
      );
    burstCostCents ??=
      numberMatching(entriesOf(repair), /cost|cents/i) ??
      numberMatching(
        entries,
        /(burst|repair).*(cost|cents|estimate)|(cost|cents|estimate).*(burst|repair)/i,
      );
  });

  return {
    rows,
    ...(daysLeft === undefined && burstCostCents === undefined
      ? {}
      : {
          repairWindow: {
            ...(daysLeft === undefined ? {} : { daysLeft }),
            ...(burstCostCents === undefined ? {} : { burstCostCents }),
          },
        }),
  };
}

export interface DrainageSystemRow {
  readonly fieldId: string;
  readonly tileInstalled?: boolean;
  readonly tileBlowout?: boolean;
  readonly tileConditionPct?: number;
  /** Effective drainage the engine applies, millimetres per day. */
  readonly effectiveDrainageMmPerDay?: number;
  readonly waterwayConditionPct?: number;
  readonly outletBlocked?: boolean;
  readonly outletControl?: 'free' | 'controlled';
  readonly pondedMm?: number;
  /** What the system lowers, and what it leaves behind. */
  readonly note?: string;
}

/**
 * Installed drainage as the field observation publishes it: tile state,
 * effective rate, waterway and outlet condition, and ponding. A field with no
 * drainage value is omitted rather than shown as a zero-drainage row. The note
 * names what drainage lowers (ponded water) and what it cannot fix (compaction
 * and nutrients already lost), without inventing a number.
 */
export function drainageSystem(fields: readonly unknown[]): DrainageSystemRow[] {
  const rows: DrainageSystemRow[] = [];
  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const fieldId =
      typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `field-${index + 1}`;
    const tileInstalled =
      typeof record['tileInstalled'] === 'boolean'
        ? record['tileInstalled']
        : undefined;
    const tileBlowout =
      typeof record['tileBlowout'] === 'boolean'
        ? record['tileBlowout']
        : undefined;
    const tileConditionPct = numeric(record['tileConditionPct']);
    const effectiveDrainageMmPerDay = numeric(
      record['effectiveDrainageMmPerDay'],
    );
    const waterwayConditionPct = numeric(record['waterwayConditionPct']);
    const outletBlocked =
      typeof record['outletBlocked'] === 'boolean'
        ? record['outletBlocked']
        : undefined;
    const outletControlValue = record['outletControl'];
    const outletControl =
      outletControlValue === 'free' || outletControlValue === 'controlled'
        ? outletControlValue
        : undefined;
    const pondedMm = numeric(record['pondedMm']);
    if (
      tileInstalled === undefined &&
      tileBlowout === undefined &&
      tileConditionPct === undefined &&
      effectiveDrainageMmPerDay === undefined &&
      waterwayConditionPct === undefined &&
      outletBlocked === undefined &&
      outletControl === undefined &&
      pondedMm === undefined
    ) {
      return;
    }
    const note =
      tileInstalled === true
        ? [
            effectiveDrainageMmPerDay === undefined
              ? 'Tile lowers ponded water.'
              : `Tile lowers ponded water at up to ${round(effectiveDrainageMmPerDay)} mm/day.`,
            'It does not remove compaction or restore nutrients already leached.',
            outletBlocked === true
              ? 'The outlet is blocked, so it cannot drain.'
              : undefined,
          ]
            .filter(isDefined)
            .join(' ')
        : tileInstalled === false
          ? 'No tile is installed; ponding clears only by surface drying.'
          : undefined;
    rows.push({
      fieldId,
      ...(tileInstalled === undefined ? {} : { tileInstalled }),
      ...(tileBlowout === undefined ? {} : { tileBlowout }),
      ...(tileConditionPct === undefined ? {} : { tileConditionPct }),
      ...(effectiveDrainageMmPerDay === undefined
        ? {}
        : { effectiveDrainageMmPerDay }),
      ...(waterwayConditionPct === undefined ? {} : { waterwayConditionPct }),
      ...(outletBlocked === undefined ? {} : { outletBlocked }),
      ...(outletControl === undefined ? {} : { outletControl }),
      ...(pondedMm === undefined ? {} : { pondedMm }),
      ...(note === undefined ? {} : { note }),
    });
  });
  return rows;
}

export interface ZoneFactorRow {
  readonly fieldId: string;
  readonly soilTexture?: string;
  readonly kc?: number;
  readonly stressPct?: number;
  readonly soilWaterMm?: number;
  readonly fieldCapacityMm?: number;
  readonly wiltingPointMm?: number;
  readonly infiltrationCapacityMmPerHour?: number;
  readonly hydraulicConductivityMmPerHour?: number;
  /** Engine ET demand and the actual/deficit readings behind the stress share. */
  readonly etDemandMm?: number;
  readonly etActualMm?: number;
  readonly etDeficitMm?: number;
  /** Crop water-stress coefficient (Ky) the engine applied at this stage. */
  readonly waterStressKy?: number;
  readonly stageWeightMm?: number;
}

/** Per-field irrigation factors, keeping only the values a field reports. */
export function zoneFactors(fields: readonly unknown[]): ZoneFactorRow[] {
  const rows: ZoneFactorRow[] = [];
  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const fieldId = entityIdOf(record, `field-${index + 1}`);
    const entries = entriesOf(record);
    const budget = asRecord(record['waterBudget']);

    const kc =
      numberMatching(
        entries,
        /^kc$/i,
        /^kcb$/i,
        /crop.*coefficient|coefficient.*crop/i,
      ) ??
      numberMatching(
        entriesOf(budget),
        /^kc$/i,
        /^kcb$/i,
        /crop.*coefficient|coefficient.*crop/i,
      );
    const stressEntry = numberEntryMatching(
      entries,
      /stress.*(pct|percent)|(pct|percent).*stress/i,
      /^stress$/i,
      /^waterStressPct$/i,
    );
    const deficitFactor = numberMatching(
      entries,
      /et.*deficit.*factor|deficit.*factor.*et/i,
    );
    const stressPct =
      stressEntry !== undefined
        ? /pct|percent/i.test(stressEntry[0]) || stressEntry[1] > 1
          ? round(stressEntry[1], 1)
          : round(stressEntry[1] * 100, 1)
        : deficitFactor === undefined
          ? undefined
          : round((1 - clamp(deficitFactor, 0, 1)) * 100, 1);
    const soilWaterMm = numberMatching(entries, /soil.*water|water.*soil/i);
    const stageWeightMm =
      numberMatching(
        entries,
        /stage.*weight.*mm|mm.*stage.*weight|^stageWeightMm$/i,
      ) ??
      numberMatching(
        entriesOf(budget),
        /stage.*weight.*mm|mm.*stage.*weight|^stageWeightMm$/i,
      );
    const soilTexture =
      typeof record['soilTexture'] === 'string'
        ? record['soilTexture']
        : undefined;
    const fieldCapacityMm = numberMatching(entries, /field.?capacity/i);
    const wiltingPointMm = numberMatching(entries, /wilting.?point/i);
    const infiltrationCapacityMmPerHour = numberMatching(
      entries,
      /infiltration.*capacity|capacity.*infiltration/i,
    );
    const hydraulicConductivityMmPerHour = numberMatching(
      entries,
      /hydraulic.*conductivity|conductivity.*hydraulic/i,
    );
    const etDemandMm = numberMatching(entries, /et.*demand|demand.*et/i);
    const etActualRaw = record['etActualMm'];
    const etActualMm =
      typeof etActualRaw === 'number' && Number.isFinite(etActualRaw)
        ? etActualRaw
        : undefined;
    const etDeficitRaw = record['etDeficitMm'];
    const etDeficitMm =
      typeof etDeficitRaw === 'number' && Number.isFinite(etDeficitRaw)
        ? etDeficitRaw
        : undefined;
    const waterStressKy = numberMatching(entries, /water.?stress.?ky|^ky$/i);

    if (
      soilTexture === undefined &&
      kc === undefined &&
      stressPct === undefined &&
      soilWaterMm === undefined &&
      fieldCapacityMm === undefined &&
      wiltingPointMm === undefined &&
      infiltrationCapacityMmPerHour === undefined &&
      hydraulicConductivityMmPerHour === undefined &&
      etDemandMm === undefined &&
      etActualMm === undefined &&
      etDeficitMm === undefined &&
      stageWeightMm === undefined
    ) {
      return;
    }
    rows.push({
      fieldId,
      ...(soilTexture === undefined ? {} : { soilTexture }),
      ...(kc === undefined ? {} : { kc }),
      ...(stressPct === undefined ? {} : { stressPct }),
      ...(soilWaterMm === undefined ? {} : { soilWaterMm }),
      ...(fieldCapacityMm === undefined ? {} : { fieldCapacityMm }),
      ...(wiltingPointMm === undefined ? {} : { wiltingPointMm }),
      ...(infiltrationCapacityMmPerHour === undefined
        ? {}
        : { infiltrationCapacityMmPerHour }),
      ...(hydraulicConductivityMmPerHour === undefined
        ? {}
        : { hydraulicConductivityMmPerHour }),
      ...(etDemandMm === undefined ? {} : { etDemandMm }),
      ...(etActualMm === undefined ? {} : { etActualMm }),
      ...(etDeficitMm === undefined ? {} : { etDeficitMm }),
      ...(waterStressKy === undefined ? {} : { waterStressKy }),
      ...(stageWeightMm === undefined ? {} : { stageWeightMm }),
    });
  });
  return rows;
}

export interface SensorConfidenceRow {
  readonly sensorId: string;
  /** Player-facing name the record carries, when it has one. */
  readonly label?: string;
  /** Field the sensor sits on, when the record publishes one. */
  readonly fieldId?: string;
  readonly confidencePct?: number;
  readonly lastReadDay?: number;
  readonly status?: string;
}

const SENSOR_KIND = /sensor|station|probe|monitor|collar|imagery/i;

/**
 * Sensor records with a published confidence, last reading and status. A
 * record that reports none of them still appears by its sensor id so the desk
 * can show a labelled empty row.
 */
export function sensorConfidence(
  records: readonly EntityRecordView[],
): SensorConfidenceRow[] {
  const rows = new Map<string, SensorConfidenceRow>();
  for (const record of records) {
    const fields = asRecord(record.fields);
    const entries = entriesOf(fields);
    const sensorish =
      SENSOR_KIND.test(record.kind) ||
      entries.some(([key]) =>
        /sensor|confidence|accuracy|last.?read/i.test(key),
      );
    if (!sensorish) continue;

    const sensorId = record.id;
    const fieldId =
      typeof fields['fieldId'] === 'string'
        ? fields['fieldId']
        : typeof fields['field_id'] === 'string'
          ? fields['field_id']
          : undefined;
    const confidenceEntry = numberEntryMatching(
      entries,
      /confidence|accuracy/i,
    );
    const confidencePct =
      confidenceEntry === undefined
        ? undefined
        : /pct|percent/i.test(confidenceEntry[0]) || confidenceEntry[1] > 1
          ? round(confidenceEntry[1], 1)
          : round(confidenceEntry[1] * 100, 1);
    const lastReadDay = numberMatching(
      entries,
      /last.*(read|reading)|reading.*day|observed.*day/i,
    );
    const status =
      textMatching(entries, /status|state|condition/i) ??
      (fields['active'] === true
        ? 'active'
        : fields['active'] === false
          ? 'inactive'
          : undefined);

    const row: SensorConfidenceRow = {
      sensorId,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(fieldId === undefined ? {} : { fieldId }),
      ...(confidencePct === undefined ? {} : { confidencePct }),
      ...(lastReadDay === undefined ? {} : { lastReadDay }),
      ...(status === undefined ? {} : { status }),
    };
    const existing = rows.get(sensorId);
    rows.set(sensorId, existing === undefined ? row : { ...row, ...existing });
  }
  return [...rows.values()];
}

export function droughtBand(fields: readonly unknown[]): DroughtBand {
  const found =
    fields
      .map((field) =>
        findNumber(field, [/pct.?of.?normal|percent.?of.?normal|normal.*pct/i]),
      )
      .find((entry) => entry !== undefined) ??
    fields
      .map((field) => findNumber(field, [/drought/i]))
      .find((entry) => entry !== undefined);
  if (found === undefined) return { tone: 'muted' };

  const explicitNormalPct =
    /normal/i.test(found.key) && /pct|percent/i.test(found.key);
  // Engine droughtSeverity is 0 = none, 1 = severe (water-rights.ts), so the
  // percent of normal is its complement; a 0-100 percentage is already normal.
  const pctOfNormal = Math.round(
    explicitNormalPct
      ? clamp(found.value, 0, 100)
      : found.value <= 1
        ? (1 - found.value) * 100
        : 100 - clamp(found.value, 0, 100),
  );
  return {
    pctOfNormal,
    source: found.key,
    tone:
      pctOfNormal >= 80 ? 'success' : pctOfNormal >= 50 ? 'warning' : 'danger',
    label:
      pctOfNormal >= 80
        ? 'Normal'
        : pctOfNormal >= 50
          ? 'Moderate drought'
          : 'Severe drought',
  };
}

export interface WaterServiceView {
  readonly fieldId: string;
  readonly sourceId: string;
  readonly kind: string;
  readonly flowPerHour?: number;
  readonly annualLimitMl?: number;
  readonly usedMl?: number;
  readonly remainingMl?: number;
  readonly dailyCapacityMm?: number;
  readonly tariffCentsPerUnit?: number;
  readonly tariffUnit?: string;
  readonly reliabilityPct?: number;
  readonly curtailmentRightPct?: number;
  readonly curtailmentAdvisoryRisk?: string;
  readonly status?: string;
  readonly nextRejectionCode?: string;
  readonly nextRejectionReason?: string;
  readonly pivotUniformityPct?: number;
  readonly pivotClogged?: boolean;
  readonly droughtSeverity?: number;
  readonly expiresYearIndex?: number;
  readonly priorityYear?: number;
  readonly enablingTool?: string;
  readonly basis?: string;
  readonly settlementInput?: boolean;
}

/**
 * The engine's water service readout, one row per field that publishes it.
 * Every value is read from `waterService`; a field without the block is absent
 * rather than filled with a plausible default.
 */
export function waterServiceView(
  fields: readonly unknown[],
): WaterServiceView[] {
  const rows: WaterServiceView[] = [];
  for (const raw of fields) {
    const record = asRecord(raw);
    const service = asRecord(record['waterService']);
    if (Object.keys(service).length === 0) continue;
    const fieldId =
      typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : typeof record['id'] === 'string'
          ? record['id']
          : undefined;
    if (fieldId === undefined) continue;
    const curtailment = asRecord(service['curtailment']);
    const flowPerHour = numeric(service['flowPerHour']);
    const annualLimitMl = numeric(service['annualLimitMl']);
    const usedMl = numeric(service['usedMl']);
    const remainingMl = numeric(service['remainingMl']);
    const dailyCapacityMm = numeric(service['dailyCapacityMm']);
    const tariffCentsPerUnit = numeric(service['tariffCentsPerUnit']);
    const reliabilityPct = numeric(service['reliabilityPct']);
    const curtailmentRightPct = numeric(curtailment['rightPct']);
    const pivotUniformity =
      service['pivotUniformityPct'] === null
        ? undefined
        : numeric(service['pivotUniformityPct']);
    const droughtSeverity = numeric(service['droughtSeverity']);
    const expiresYearIndex =
      service['expiresYearIndex'] === null
        ? undefined
        : numeric(service['expiresYearIndex']);
    const priorityYear = numeric(service['priorityYear']);
    rows.push({
      fieldId,
      sourceId:
        typeof service['sourceId'] === 'string' ? service['sourceId'] : 'none',
      kind: typeof service['kind'] === 'string' ? service['kind'] : 'unknown',
      ...(flowPerHour === undefined ? {} : { flowPerHour }),
      ...(annualLimitMl === undefined ? {} : { annualLimitMl }),
      ...(usedMl === undefined ? {} : { usedMl }),
      ...(remainingMl === undefined ? {} : { remainingMl }),
      ...(dailyCapacityMm === undefined ? {} : { dailyCapacityMm }),
      ...(tariffCentsPerUnit === undefined ? {} : { tariffCentsPerUnit }),
      ...(typeof service['tariffUnit'] === 'string'
        ? { tariffUnit: service['tariffUnit'] }
        : {}),
      ...(reliabilityPct === undefined ? {} : { reliabilityPct }),
      ...(curtailmentRightPct === undefined ? {} : { curtailmentRightPct }),
      ...(typeof curtailment['advisoryRisk'] === 'string'
        ? { curtailmentAdvisoryRisk: curtailment['advisoryRisk'] }
        : {}),
      ...(typeof service['status'] === 'string'
        ? { status: service['status'] }
        : {}),
      ...(typeof service['nextRejectionCode'] === 'string'
        ? { nextRejectionCode: service['nextRejectionCode'] }
        : {}),
      ...(typeof service['nextRejectionReason'] === 'string'
        ? { nextRejectionReason: service['nextRejectionReason'] }
        : {}),
      ...(pivotUniformity === undefined
        ? {}
        : { pivotUniformityPct: pivotUniformity }),
      ...(service['pivotClogged'] === true ? { pivotClogged: true } : {}),
      ...(droughtSeverity === undefined ? {} : { droughtSeverity }),
      ...(expiresYearIndex === undefined ? {} : { expiresYearIndex }),
      ...(priorityYear === undefined ? {} : { priorityYear }),
      ...(typeof service['enablingTool'] === 'string'
        ? { enablingTool: service['enablingTool'] }
        : {}),
      ...(typeof service['basis'] === 'string'
        ? { basis: service['basis'] }
        : {}),
      ...(typeof service['settlementInput'] === 'boolean'
        ? { settlementInput: service['settlementInput'] }
        : {}),
    });
  }
  return rows;
}

export interface WaterSourceOption {
  readonly id: string;
  readonly sourceType: string;
  readonly reliableFlowLpm?: number;
  readonly costCentsPerMl?: number;
  readonly reliabilityPct?: number;
  readonly availabilityFactor?: number;
  readonly recommended?: boolean;
}

/**
 * Catalog water sources with their drought-adjusted flow, tariff and
 * reliability, as the field water budget publishes them. Well and river sit
 * side by side so source choice is a comparison, not a text field.
 */
export function waterSourceOptions(
  fields: readonly unknown[],
): WaterSourceOption[] {
  const rows = new Map<string, WaterSourceOption>();
  for (const raw of fields) {
    const budget = asRecord(asRecord(raw)['waterBudget']);
    const sources = Array.isArray(budget['sources']) ? budget['sources'] : [];
    for (const entry of sources) {
      const source = asRecord(entry);
      const id = typeof source['id'] === 'string' ? source['id'] : undefined;
      if (id === undefined || rows.has(id)) continue;
      const reliableFlowLpm = numeric(source['reliableFlowLpm']);
      const costCentsPerMl = numeric(source['costCentsPerMl']);
      const reliabilityPct = numeric(source['reliabilityPct']);
      const availabilityFactor = numeric(source['availabilityFactor']);
      rows.set(id, {
        id,
        sourceType:
          typeof source['sourceType'] === 'string'
            ? source['sourceType']
            : 'source',
        ...(reliableFlowLpm === undefined ? {} : { reliableFlowLpm }),
        ...(costCentsPerMl === undefined ? {} : { costCentsPerMl }),
        ...(reliabilityPct === undefined ? {} : { reliabilityPct }),
        ...(availabilityFactor === undefined ? {} : { availabilityFactor }),
        ...(source['recommended'] === true ? { recommended: true } : {}),
      });
    }
  }
  return [...rows.values()];
}

export interface IrrigationPlannerRow {
  readonly fieldId: string;
  readonly crop?: string;
  readonly stage?: string;
  readonly stageWeight?: number;
  readonly inPeakWindow?: boolean;
  readonly peakStages?: readonly string[];
  readonly soilWaterMm?: number;
  readonly fieldCapacityMm?: number;
  readonly soilWaterPct?: number;
  readonly stressPct?: number;
  readonly pivotUniformityPct?: number;
  readonly sourceId?: string;
  readonly sourceKind?: string;
  readonly tariffCentsPerMl?: number;
  readonly serviceStatus?: string;
  readonly nextRejectionCode?: string;
  readonly nextRejectionReason?: string;
  /** Engine sensor-informed irrigation advice for this field. */
  readonly advisedMm?: number;
  readonly adviceConfidencePct?: number;
  readonly adviceSensorDerived?: boolean;
}

/**
 * Cross-field irrigation planner rows: one per field, sorted by stage weight
 * (highest first) then by soil-water fill (driest first). Days left in the
 * window is not published by the engine, so it is absent rather than guessed;
 * the suggested depth settles inside the pass wizard.
 */
export function irrigationPlanner(
  fields: readonly unknown[],
): IrrigationPlannerRow[] {
  const services = new Map(
    waterServiceView(fields).map((row) => [row.fieldId, row]),
  );
  const zones = new Map(zoneFactors(fields).map((row) => [row.fieldId, row]));
  const rows = fields.map((raw, index) => {
    const record = asRecord(raw);
    const fieldId =
      typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `field-${index + 1}`;
    const window = stageWindow(record);
    const service = services.get(fieldId);
    const zone = zones.get(fieldId);
    const advice = asRecord(record['irrigationAdvice']);
    const advisedMm = numeric(advice['advisedMm']);
    const adviceConfidencePct = numeric(advice['confidencePct']);
    const adviceSensorDerived = advice['sensorDerived'] === true;
    const soilWaterMm = numeric(record['soilWaterMm']) ?? zone?.soilWaterMm;
    const fieldCapacityMm = numeric(record['fieldCapacityMm']);
    const cropRecord = asRecord(record['crop']);
    const crop =
      typeof record['cropId'] === 'string'
        ? record['cropId']
        : typeof record['crop'] === 'string'
          ? record['crop']
          : typeof cropRecord['id'] === 'string'
            ? cropRecord['id']
            : undefined;
    return {
      fieldId,
      ...(crop === undefined ? {} : { crop }),
      ...(window.stage === undefined ? {} : { stage: window.stage }),
      ...(window.weight === undefined ? {} : { stageWeight: window.weight }),
      ...(window.inPeakWindow === undefined
        ? {}
        : { inPeakWindow: window.inPeakWindow }),
      ...(window.peakStages === undefined
        ? {}
        : { peakStages: window.peakStages }),
      ...(soilWaterMm === undefined ? {} : { soilWaterMm }),
      ...(fieldCapacityMm === undefined ? {} : { fieldCapacityMm }),
      ...(soilWaterMm === undefined ||
      fieldCapacityMm === undefined ||
      fieldCapacityMm <= 0
        ? {}
        : {
            soilWaterPct: round(
              clamp((soilWaterMm / fieldCapacityMm) * 100, 0, 100),
              1,
            ),
          }),
      ...(zone?.stressPct === undefined ? {} : { stressPct: zone.stressPct }),
      ...(service?.pivotUniformityPct === undefined
        ? {}
        : { pivotUniformityPct: service.pivotUniformityPct }),
      ...(service?.sourceId === undefined
        ? {}
        : { sourceId: service.sourceId }),
      ...(service?.kind === undefined ? {} : { sourceKind: service.kind }),
      ...(service?.tariffCentsPerUnit === undefined
        ? {}
        : { tariffCentsPerMl: service.tariffCentsPerUnit }),
      ...(service?.status === undefined
        ? {}
        : { serviceStatus: service.status }),
      ...(service?.nextRejectionCode === undefined
        ? {}
        : { nextRejectionCode: service.nextRejectionCode }),
      ...(service?.nextRejectionReason === undefined
        ? {}
        : { nextRejectionReason: service.nextRejectionReason }),
      ...(advisedMm === undefined ? {} : { advisedMm }),
      ...(adviceConfidencePct === undefined
        ? {}
        : { adviceConfidencePct }),
      ...(advisedMm === undefined
        ? {}
        : { adviceSensorDerived }),
    };
  });
  return sortBy(
    rows,
    [(row) => row.stageWeight ?? 0, 'desc'],
    (row) => row.soilWaterPct ?? 100,
    (row) => row.fieldId,
  );
}

export type AssetWatchServiceState = 'ok' | 'degraded' | 'blocked';

/** One row of the engine's unified asset watch list. */
export interface AssetWatchRow {
  readonly assetId: string;
  readonly kind: string;
  readonly condition: number;
  readonly serviceState: AssetWatchServiceState;
  readonly affects: readonly string[];
  readonly enablingTool?: string;
  readonly pausedWorkOrderIds: readonly string[];
  /** Persisted inspection day-of-year, when the engine carries one. */
  readonly dueDay?: number;
  /** Year-aware whole days until the deadline; negative when overdue. */
  readonly daysUntilDue?: number;
}

const SERVICE_STATES: ReadonlySet<string> = new Set([
  'ok',
  'degraded',
  'blocked',
]);

/**
 * Reads `desks.infrastructure.assetWatch`. The engine already decides the
 * service state, affects and recovery tool; this only drops malformed rows and
 * keeps the published order.
 */
export function assetWatchRows(raw: unknown): AssetWatchRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    const record = asRecord(entry);
    const assetId = record['assetId'];
    const condition = numeric(record['condition']);
    const serviceState = record['serviceState'];
    if (
      typeof assetId !== 'string' ||
      assetId.length === 0 ||
      condition === undefined ||
      typeof serviceState !== 'string' ||
      !SERVICE_STATES.has(serviceState)
    ) {
      return [];
    }
    const kind = record['kind'];
    const affects = Array.isArray(record['affects'])
      ? record['affects'].filter(
          (affect): affect is string => typeof affect === 'string',
        )
      : [];
    const enablingTool = record['enablingTool'];
    const paused = Array.isArray(record['pausedWorkOrderIds'])
      ? record['pausedWorkOrderIds'].filter(
          (id): id is string => typeof id === 'string',
        )
      : [];
    const dueDay = numeric(record['dueDay']);
    const daysUntilDue = numeric(record['daysUntilDue']);
    return [
      {
        assetId,
        kind: typeof kind === 'string' ? kind : 'asset',
        condition: clamp(condition, 0, 100),
        serviceState: serviceState as AssetWatchServiceState,
        affects,
        ...(typeof enablingTool === 'string' && enablingTool.length > 0
          ? { enablingTool }
          : {}),
        pausedWorkOrderIds: paused,
        ...(dueDay === undefined ? {} : { dueDay }),
        ...(daysUntilDue === undefined ? {} : { daysUntilDue }),
      },
    ];
  });
}

/**
 * Watch rows the engine reports as blocked. The blocked banner names every
 * blocked asset (field access, irrigation, pump, ...) and words each row from
 * its published affects; the service state and affects come from the engine.
 */
export function blockedAccessRows(
  rows: readonly AssetWatchRow[],
): AssetWatchRow[] {
  return rows.filter((row) => row.serviceState === 'blocked');
}

/** One energy installation with the structure condition that derates it. */
export interface EnergySiteRow {
  readonly id: string;
  /** Player-facing name the record carries, when it has one. */
  readonly label?: string;
  readonly technology?: string;
  readonly fieldId?: string;
  readonly acres?: number;
  readonly capacityKw?: number;
  readonly performanceRatio?: number;
  readonly capitalCents?: number;
  readonly annualRevenueCents?: number;
  readonly decommissionLiabilityCents?: number;
  readonly conditionPct?: number;
  readonly lastSettledKwhGenerated?: number;
  /** Crop year of the last settlement; absent until the site settles once. */
  readonly lastSettledYearIndex?: number;
  /** Day of the season settlement is due, when the record publishes it. */
  readonly settlementDueDay?: number;
  /** True when the last settlement belongs to the current crop year. */
  readonly settledThisYear?: boolean;
  /** The day's solar resource (MJ/m2) the engine metered production from. */
  readonly solarMjToday?: number;
  /** Today's metered production for a solar site, when the engine publishes it. */
  readonly todayKwh?: number;
}

const ENERGY_SITE_KIND = /^energy.?site$/i;

/**
 * Reads energy installation records and joins each to its structure record by
 * id for condition. Every field is optional: absent values stay absent so the
 * card can print `Not published` instead of a plausible default.
 */
export function energySiteRows(
  records: readonly EntityRecordView[],
  yearIndex?: number,
): EnergySiteRow[] {
  const structures = new Map<string, Record<string, unknown>>();
  for (const record of records) {
    if (!/^structure$/i.test(record.kind)) continue;
    structures.set(record.id, asRecord(record.fields));
  }
  return records.flatMap((record): EnergySiteRow[] => {
    if (!ENERGY_SITE_KIND.test(record.kind)) return [];
    const fields = asRecord(record.fields);
    const structure = structures.get(record.id);
    const technology =
      typeof fields['technology'] === 'string'
        ? fields['technology']
        : undefined;
    const fieldId =
      typeof fields['fieldId'] === 'string' ? fields['fieldId'] : undefined;
    const acres = numeric(fields['acres']);
    const capacityKw = numeric(fields['capacityKw']);
    const performanceRatio = numeric(fields['performanceRatio']);
    const capitalCents = numeric(fields['capitalCents']);
    const annualRevenueCents = numeric(fields['annualRevenueCents']);
    const decommissionLiabilityCents = numeric(
      fields['decommissionLiabilityCents'],
    );
    const conditionPct = numeric(structure?.['condition']);
    const lastSettledKwhGenerated = numeric(fields['lastSettledKwhGenerated']);
    const lastSettledYearIndex = numeric(fields['lastSettledYearIndex']);
    const settlementDueDay = numeric(fields['settlementDueDay']);
    const solarMjToday = numeric(fields['solarMjToday']);
    const todayKwh = numeric(fields['todayKwh']);
    const currentYearIndex =
      yearIndex !== undefined && Number.isFinite(yearIndex)
        ? yearIndex
        : numeric(fields['yearIndex']);
    const settledThisYear =
      lastSettledYearIndex === undefined || currentYearIndex === undefined
        ? undefined
        : lastSettledYearIndex === currentYearIndex;
    return [
      {
        id: record.id,
        ...(record.label === undefined ? {} : { label: record.label }),
        ...(technology === undefined ? {} : { technology }),
        ...(fieldId === undefined ? {} : { fieldId }),
        ...(acres === undefined ? {} : { acres }),
        ...(capacityKw === undefined ? {} : { capacityKw }),
        ...(performanceRatio === undefined ? {} : { performanceRatio }),
        ...(capitalCents === undefined ? {} : { capitalCents }),
        ...(annualRevenueCents === undefined ? {} : { annualRevenueCents }),
        ...(decommissionLiabilityCents === undefined
          ? {}
          : { decommissionLiabilityCents }),
        ...(conditionPct === undefined ? {} : { conditionPct }),
        ...(lastSettledKwhGenerated === undefined
          ? {}
          : { lastSettledKwhGenerated }),
        ...(lastSettledYearIndex === undefined ? {} : { lastSettledYearIndex }),
        ...(settlementDueDay === undefined ? {} : { settlementDueDay }),
        ...(settledThisYear === undefined ? {} : { settledThisYear }),
        ...(solarMjToday === undefined ? {} : { solarMjToday }),
        ...(todayKwh === undefined ? {} : { todayKwh }),
      },
    ];
  });
}
