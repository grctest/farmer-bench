import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';
import { asRecord } from './format';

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
          .filter((part): part is string => part !== undefined)
          .join(' · ');

  return {
    ...(stage === undefined ? {} : { stage }),
    ...(windowDays === undefined ? {} : { windowDays }),
    ...(note === undefined ? {} : { note }),
  };
}

export interface WinterisationRow {
  readonly id: string;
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
      burstId ??= record.id;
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

export interface ZoneFactorRow {
  readonly fieldId: string;
  readonly kc?: number;
  readonly stressPct?: number;
  readonly soilWaterMm?: number;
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

    if (
      kc === undefined &&
      stressPct === undefined &&
      soilWaterMm === undefined &&
      stageWeightMm === undefined
    ) {
      return;
    }
    rows.push({
      fieldId,
      ...(kc === undefined ? {} : { kc }),
      ...(stressPct === undefined ? {} : { stressPct }),
      ...(soilWaterMm === undefined ? {} : { soilWaterMm }),
      ...(stageWeightMm === undefined ? {} : { stageWeightMm }),
    });
  });
  return rows;
}

export interface SensorConfidenceRow {
  readonly sensorId: string;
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
  };
}
