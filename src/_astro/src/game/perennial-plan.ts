import { sort, sortBy } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format';
import { asRecord } from './format';
import { workWindowState } from './work-window';

// @lat: [[web-client#Web client#Game logic#Perennial plan]]
export type PerennialTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface PerennialLine {
  readonly label: string;
  readonly value: string;
  readonly tone?: PerennialTone;
}

export interface BlockChoice {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly fields: Readonly<Record<string, string | number | boolean>>;
}

export interface BlockPlan {
  readonly lines: readonly PerennialLine[];
  readonly warnings: readonly string[];
  /** Published crop load and its engine target, for the crop-load meter. */
  readonly cropLoadPct?: number;
  readonly cropLoadTargetPct?: number;
}

export interface VintageRow {
  readonly year: number;
  readonly status: string;
  readonly yield?: number;
  readonly price?: number;
  readonly priceCents?: boolean;
  /** True when the year record is an advisory entry, not a settled vintage. */
  readonly advisory?: boolean;
}

export interface FruitLot {
  readonly id: string;
  readonly productId?: string;
  readonly quantity?: number;
  readonly unit?: string;
  readonly grade?: string;
  readonly valueCents?: number;
  readonly provisional?: boolean;
  readonly haircutPct?: number;
  readonly unhaircutValueCents?: number;
}

export type WindowKind = 'prune' | 'thin' | 'harvest';

export interface WindowAlert {
  readonly id: string;
  readonly window: WindowKind;
  readonly label: string;
  readonly startDay?: number;
  readonly dueDay: number;
  readonly daysLeft: number;
  /** True while the window is open now, including a wrap-around window. */
  readonly open: boolean;
  /** Days since the last close; 0 while open or before the first open. */
  readonly daysLate: number;
  /** True when the window crosses the year boundary (e.g. prune 350-70). */
  readonly wraps: boolean;
  /** True for the soonest window: the one to act on first. */
  readonly earliest?: boolean;
}

const BLOCK = /perennial|orchard|vineyard|block|stand|tree|vine|strawberry/i;
const FRUIT =
  /fruit|orchard|vineyard|perennial|harvest|apple|grape|peach|cherry|strawberry|berry/i;
const FROST = /frost|freeze/i;
const COLD = /(min|low).?(temp|c\b)|tmin|temperature/i;
const YEAR =
  /^(vintage([_-]?year)?|year([_-]?index)?|harvest[_-]?year|crop[_-]?year|production[_-]?year)$/i;
const STATUS = /^status$|state|stage|bearing|harvested|quality/i;
const WINDOW_KEY =
  /(prune|thin|harvest).*(due|day|window|start|end|deadline|date)|(due|day|window|start|end|deadline|date).*(prune|thin|harvest)/i;
const HARVEST_WARNING_DAYS = 7;
/** Care windows further out than this are not actionable yet. */
const WINDOW_LOOKAHEAD_DAYS = 90;
/** Recently closed windows stay visible this long, flagged as late. */
const WINDOW_LATE_DAYS = 30;

type FieldValue = string | number | boolean;

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function asText(value: unknown): string | undefined {
  if (typeof value === 'string') return value.length === 0 ? undefined : value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

function findEntry(
  fields: Readonly<Record<string, unknown>>,
  pattern: RegExp,
): [string, unknown] | undefined {
  return Object.entries(fields).find(([key]) => pattern.test(key));
}

function findNumber(
  fields: Readonly<Record<string, unknown>>,
  pattern: RegExp,
): number | undefined {
  const entry = findEntry(fields, pattern);
  return entry === undefined ? undefined : asNumber(entry[1]);
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function daySpan(value: unknown): { start: number; end?: number } | undefined {
  const [start, end] = String(value).match(/\d+/g) ?? [];
  if (start === undefined) return undefined;
  return end === undefined ? { start: +start } : { start: +start, end: +end };
}

/**
 * Perennial, orchard, vineyard and block records with their reported fields.
 * Nested blocks on field observations are keyed by field id first, so two
 * blocks of one crop in two fields never collapse into a single record. A
 * record-backed block is only kept when no field already represents it.
 */
export function blockChoices(
  records: readonly EntityRecordView[],
  fields: readonly unknown[] = [],
): BlockChoice[] {
  const choices: BlockChoice[] = [];
  const fieldCropIds = new Set<string>();
  fields.forEach((raw, index) => {
    const row = asRecord(raw);
    const block = asRecord(row['perennialBlock']);
    if (Object.keys(block).length === 0) return;
    const out: Record<string, FieldValue> = {};
    for (const [key, value] of Object.entries(row)) {
      if (
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        out[key] = value;
      }
    }
    for (const [key, value] of Object.entries(block)) {
      if (
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        out[key] = value;
      }
    }
    const removal = asRecord(block['removal']);
    for (const [key, value] of Object.entries(removal)) {
      if (typeof value === 'number' || typeof value === 'string') {
        out[`removal_${key}`] = value;
      }
    }
    const fieldId =
      asText(row['fieldId'] ?? row['field_id'] ?? row['id']) ??
      `field-${index + 1}`;
    out['fieldId'] = fieldId;
    const cropId = asText(block['cropId']);
    if (cropId !== undefined) fieldCropIds.add(cropId.toLowerCase());
    choices.push({ id: fieldId, kind: 'perennialBlock', fields: out });
  });
  for (const record of records) {
    const hay = `${record.kind} ${record.id} ${record.label ?? ''}`;
    if (!BLOCK.test(hay)) continue;
    const recordFields = asRecord(record.fields);
    const cropId = asText(recordFields['cropId']);
    if (cropId !== undefined && fieldCropIds.has(cropId.toLowerCase())) {
      continue;
    }
    choices.push({
      id: record.id,
      kind: record.kind,
      ...(record.label === undefined ? {} : { label: record.label }),
      fields: recordFields as Record<string, FieldValue>,
    });
  }
  return choices;
}

/** Block detail lines plus care warnings, all read from the record fields. */
export interface CareWindowReadout {
  /** True while today falls inside the published care window. */
  readonly open: boolean;
  readonly startDay: number;
  readonly endDay: number;
  /** First day the next window opens; null while the window is open now. */
  readonly nextOpenDay: number | null;
  readonly nextOpenYearIndex: number;
  /** True until the care work is done for the current season. */
  readonly due: boolean;
}

/**
 * Engine care-window state for a block's prune or thin action. Every value
 * comes from the published field observation; absent keys stay undefined
 * rather than being reconstructed from calendar math in the client.
 */
export function careWindowReadout(
  block: BlockChoice,
  kind: 'prune' | 'thin',
): CareWindowReadout | undefined {
  const fields = asRecord(block.fields);
  const startDay = asNumber(fields[`${kind}StartDay`]);
  const endDay = asNumber(fields[`${kind}EndDay`]);
  const open = fields[`${kind}WindowOpen`];
  if (
    startDay === undefined ||
    endDay === undefined ||
    typeof open !== 'boolean'
  ) {
    return undefined;
  }
  const nextOpenDay = asNumber(fields[`${kind}NextOpenDay`]);
  const nextOpenYearIndex = asNumber(fields[`${kind}NextOpenYearIndex`]);
  return {
    open,
    startDay,
    endDay,
    nextOpenDay: nextOpenDay ?? null,
    nextOpenYearIndex: nextOpenYearIndex ?? 0,
    due: fields[`${kind}Due`] === true,
  };
}

export function blockPlan(block: BlockChoice, currentDay: number): BlockPlan {
  const fields = asRecord(block.fields);
  const lines: PerennialLine[] = [];
  const warnings: string[] = [];

  lines.push({ label: 'Block', value: block.id });
  const crop = asText(
    findEntry(
      fields,
      /crop(Id|Name|Type)?$|variety|cultivar|scion|rootstock|species/i,
    )?.[1],
  );
  lines.push(
    crop === undefined
      ? { label: 'Crop', value: 'not reported', tone: 'muted' }
      : { label: 'Crop', value: crop },
  );
  const acres = findNumber(fields, /acre|areaAcres|sizeAcres|hectare/i);
  lines.push(
    acres === undefined
      ? { label: 'Acres', value: 'not reported', tone: 'muted' }
      : { label: 'Acres', value: `${round(acres)} ac` },
  );
  const age = findNumber(
    fields,
    /^age|ageYears|age_years|standAge|treeAge|vineAge|blockAge|yearsSince/i,
  );
  lines.push(
    age === undefined
      ? { label: 'Age', value: 'not reported', tone: 'muted' }
      : { label: 'Age', value: `${round(age)} yr` },
  );

  let chillHours: number | undefined;
  let chillRequired: number | undefined;
  let chillFraction: number | undefined;
  for (const [key, value] of Object.entries(fields)) {
    if (!/chill/i.test(key)) continue;
    const n = asNumber(value);
    if (n === undefined) continue;
    if (/(requir|need|target)/i.test(key)) chillRequired ??= n;
    else if (/(fraction|pct|percent|progress)/i.test(key)) chillFraction ??= n;
    else chillHours ??= n;
  }
  const chillShort =
    chillHours !== undefined && chillRequired !== undefined
      ? Math.max(0, chillRequired - chillHours)
      : undefined;
  const chillPct =
    chillFraction === undefined
      ? undefined
      : Math.round(chillFraction <= 1 ? chillFraction * 100 : chillFraction);
  if (
    chillHours !== undefined ||
    chillRequired !== undefined ||
    chillPct !== undefined
  ) {
    const parts: string[] = [];
    if (chillHours !== undefined) parts.push(`${round(chillHours)} h`);
    if (chillRequired !== undefined) parts.push(`of ${round(chillRequired)} h`);
    if (chillPct !== undefined) parts.push(`${chillPct}%`);
    const short = (chillShort ?? 0) > 0 || (chillPct ?? 100) < 100;
    lines.push({
      label: 'Chill hours',
      value: parts.join(' '),
      ...(short ? { tone: 'warning' as const } : {}),
    });
  }
  if (chillShort !== undefined && chillShort > 0) {
    warnings.push(
      `Chill shortfall: ${round(chillShort)} h short of ${round(chillRequired ?? 0)} h.`,
    );
  } else if (chillPct !== undefined && chillPct < 100) {
    warnings.push(`Chill shortfall: ${chillPct}% of required chill reached.`);
  }

  let cropLoad: number | undefined;
  let cropLoadCap: number | undefined;
  for (const [key, value] of Object.entries(fields)) {
    if (!/crop.?load/i.test(key)) continue;
    const n = asNumber(value);
    if (n === undefined) continue;
    if (/(target|max|cap|ideal)/i.test(key)) cropLoadCap ??= n;
    else cropLoad ??= n;
  }
  if (cropLoad !== undefined || cropLoadCap !== undefined) {
    const parts = [
      cropLoad === undefined ? 'not reported' : `${round(cropLoad)}%`,
      ...(cropLoadCap === undefined
        ? []
        : [`engine target ${round(cropLoadCap)}%`]),
    ];
    const over =
      cropLoad !== undefined &&
      cropLoadCap !== undefined &&
      cropLoad > cropLoadCap;
    lines.push({
      label: 'Crop load',
      value: parts.join(' · '),
      ...(over ? { tone: 'warning' as const } : {}),
    });
    if (over && cropLoad !== undefined && cropLoadCap !== undefined) {
      warnings.push(
        `Crop load ${round(cropLoad)}% is above the engine's ${round(cropLoadCap)}% target; thin fruit.`,
      );
    }
    if (cropLoad === undefined && cropLoadCap !== undefined) {
      lines.push({
        label: 'Crop-load band',
        value: `set to the ${round(cropLoadCap)}% target; the engine caps input at 100%`,
        tone: 'muted',
      });
    }
  }

  const bookValue = findNumber(fields, /net.?book.?value|book.?value/i);
  const exitValue = findNumber(
    fields,
    /^removal_salvageValueCents$|exit.?value/i,
  );
  if (bookValue !== undefined || exitValue !== undefined) {
    if (bookValue !== undefined) {
      lines.push({ label: 'Book value', value: money(bookValue) });
    }
    if (exitValue !== undefined) {
      lines.push({ label: 'Exit value', value: money(exitValue) });
    }
    if (
      bookValue !== undefined &&
      exitValue !== undefined &&
      bookValue !== exitValue
    ) {
      lines.push({
        label: 'Removal difference',
        value: `${exitValue < bookValue ? 'write-down' : 'gain'} ${money(
          Math.abs(bookValue - exitValue),
        )}`,
        tone: 'muted',
      });
    }
  } else {
    const navEntry = findEntry(fields, /nav|resale|assetValue|valueCents/i);
    const nav = navEntry === undefined ? undefined : asNumber(navEntry[1]);
    if (navEntry !== undefined && nav !== undefined) {
      lines.push({
        label: 'NAV / resale',
        value: /cents|value/i.test(navEntry[0]) ? money(nav) : String(round(nav)),
      });
    }
  }

  const yearsToBearing = findNumber(fields, /years.?to.?bearing|toBearing/i);
  const bearingAge = findNumber(fields, /bearing.?age|age.?at.?bearing/i);
  const statusText = asText(
    findEntry(fields, /bearing|status|stage|maturity/i)?.[1],
  );
  const bearingPublished = findEntry(fields, /^bearing$/)?.[1];
  let bearing: boolean | undefined;
  let bearingText: string;
  if (typeof bearingPublished === 'boolean') {
    bearing = bearingPublished;
    bearingText = bearing
      ? 'Bearing'
      : yearsToBearing !== undefined && yearsToBearing > 0
        ? `Not bearing (${round(yearsToBearing)} yr to bearing)`
        : 'Not bearing (establishment day not yet passed)';
  } else if (yearsToBearing !== undefined) {
    bearing = yearsToBearing <= 0;
    bearingText = bearing
      ? 'Bearing'
      : `Not bearing (${round(yearsToBearing)} yr to bearing)`;
  } else if (age !== undefined && bearingAge !== undefined) {
    bearing = age >= bearingAge;
    bearingText = bearing
      ? 'Bearing'
      : `Not bearing (bearing age ${round(bearingAge)} yr)`;
  } else if (statusText !== undefined) {
    if (/not.?bear|juvenile|young|immature|establish/i.test(statusText)) {
      bearing = false;
      bearingText = `Not bearing (${titleCase(statusText)})`;
    } else if (/bear|ready|mature|harvest/i.test(statusText)) {
      bearing = true;
      bearingText = `Bearing (${titleCase(statusText)})`;
    } else {
      bearingText = titleCase(statusText);
    }
  } else {
    bearingText = 'not reported';
  }
  lines.push({
    label: 'Bearing',
    value: bearingText,
    ...(bearing === undefined
      ? { tone: 'muted' as const }
      : bearing
        ? { tone: 'success' as const }
        : { tone: 'warning' as const }),
  });
  const maturityAge =
    bearingAge ??
    (age !== undefined && yearsToBearing !== undefined
      ? age + yearsToBearing
      : undefined);
  if (age !== undefined && maturityAge !== undefined && maturityAge > 0) {
    lines.push({
      label: 'Maturity timeline',
      value: `Year ${round(age)} of ${round(maturityAge)}`,
    });
  }
  const bearingYear = findNumber(
    fields,
    /bearingYearIndex|^bearingYear$/i,
  );
  if (bearingYear !== undefined) {
    lines.push({ label: 'Bearing year', value: `Year ${round(bearingYear)}` });
  }
  const nextHarvestYear = findNumber(
    fields,
    /nextHarvestYearIndex|nextHarvestYear/i,
  );
  if (nextHarvestYear !== undefined) {
    lines.push({
      label: 'Next harvest year',
      value: `Year ${round(nextHarvestYear)}`,
    });
  }
  const structureValue = findNumber(
    fields,
    /structureValueCents|structure.?value/i,
  );
  if (structureValue !== undefined) {
    lines.push({ label: 'Structure value', value: money(structureValue) });
  }
  if (bearing === false) warnings.push(`Block ${block.id} is not bearing yet.`);

  const trainingSystem = asText(findEntry(fields, /training.?system/i)?.[1]);
  if (trainingSystem !== undefined) {
    lines.push({
      label: 'Training system',
      value: titleCase(trainingSystem.replace(/_/g, ' ')),
    });
  }
  const trainingYieldFactor = findNumber(
    fields,
    /trainingSystemYieldFactor|training.?yield/i,
  );
  if (trainingYieldFactor !== undefined) {
    lines.push({ label: 'Training yield', value: `×${trainingYieldFactor}` });
  }
  const standHealth = findNumber(fields, /stand.?health/i);
  if (standHealth !== undefined) {
    lines.push({
      label: 'Stand health',
      value: `${round(standHealth)}%`,
      ...(standHealth < 50 ? { tone: 'warning' as const } : {}),
    });
  }
  const diseasePressure = findNumber(fields, /disease.?pressure/i);
  if (diseasePressure !== undefined) {
    lines.push({
      label: 'Disease pressure',
      value: `${round(diseasePressure)}%`,
      ...(diseasePressure > 0 ? { tone: 'warning' as const } : {}),
    });
  }
  const frostInjury = findNumber(fields, /frost.?injury/i);
  if (frostInjury !== undefined && frostInjury > 0) {
    lines.push({
      label: 'Frost injury',
      value: `${round(frostInjury)}%`,
      tone: 'warning' as const,
    });
  }
  const lastPrune = findNumber(fields, /last.?prune/i);
  const lastThin = findNumber(fields, /last.?thin/i);
  if (lastPrune !== undefined || lastThin !== undefined) {
    lines.push({
      label: 'Last prune / thin',
      value: `${lastPrune === undefined ? 'no prune recorded' : `prune year ${lastPrune}`} · ${lastThin === undefined ? 'no thin recorded' : `thin year ${lastThin}`}`,
    });
  }
  const horizonYears = findNumber(fields, /horizon.?years|run.?horizon/i);
  const bearsWithinHorizon = findEntry(fields, /bearsWithinHorizon/i)?.[1];
  if (horizonYears !== undefined || bearsWithinHorizon !== undefined) {
    const bearingText2 =
      bearsWithinHorizon === true
        ? 'bears within the run horizon'
        : bearsWithinHorizon === false
          ? 'the run horizon ends before this block bears'
          : undefined;
    lines.push({
      label: 'Run horizon',
      value: [
        horizonYears === undefined ? undefined : `${round(horizonYears)} yr`,
        bearingText2,
      ]
        .filter((part) => part !== undefined)
        .join(' · '),
      ...(bearsWithinHorizon === false ? { tone: 'warning' as const } : {}),
    });
  }

  const biennialStrength = findNumber(fields, /biennial.?strength/i);
  if (biennialStrength !== undefined) {
    lines.push({
      label: 'Biennial swing',
      value: `${round(biennialStrength)}% after a heavy year`,
      tone: 'muted',
    });
  }
  const thinStart = findNumber(fields, /thin.?start.?day/i);
  const thinEnd = findNumber(fields, /thin.?end.?day/i);
  if (thinStart !== undefined || thinEnd !== undefined) {
    lines.push({
      label: 'Thin window',
      value: `day ${thinStart === undefined ? '?' : round(thinStart)}–${thinEnd === undefined ? '?' : round(thinEnd)}`,
    });
  }
  const pruneStart = findNumber(fields, /prune.?start.?day/i);
  const pruneEnd = findNumber(fields, /prune.?end.?day/i);
  if (pruneStart !== undefined || pruneEnd !== undefined) {
    lines.push({
      label: 'Prune window',
      value: `day ${pruneStart === undefined ? '?' : round(pruneStart)}–${pruneEnd === undefined ? '?' : round(pruneEnd)}`,
    });
  }
  const paybackYears = findNumber(fields, /payback.?years/i);
  const bearingRevenue = findNumber(
    fields,
    /bearing.?gross.?revenue|gross.?revenue.*acre/i,
  );
  const paybackBeyond = findEntry(fields, /paybackBeyondHorizon/i)?.[1];
  if (
    paybackYears !== undefined ||
    bearingRevenue !== undefined ||
    paybackBeyond !== undefined
  ) {
    lines.push({
      label: 'Payback',
      value: [
        paybackYears === undefined ? undefined : `${round(paybackYears)} yr`,
        bearingRevenue === undefined
          ? undefined
          : `${money(bearingRevenue)}/ac-bearing`,
        paybackBeyond === true
          ? 'beyond the run horizon'
          : paybackBeyond === false
            ? 'within the run horizon'
            : undefined,
      ]
        .filter((part) => part !== undefined)
        .join(' · '),
      ...(paybackBeyond === true ? { tone: 'warning' as const } : {}),
    });
  }

  let frost: string | undefined;
  for (const [key, value] of Object.entries(fields)) {
    if (/frost.?injury/i.test(key)) continue;
    if (FROST.test(key)) {
      if (value === true) {
        frost = key;
        break;
      }
      if (typeof value === 'number' && value > 0) {
        frost = `${key} ${round(value)}`;
        break;
      }
      if (
        typeof value === 'string' &&
        value.length > 0 &&
        !/^(no|none|false|0)$/i.test(value)
      ) {
        frost = `${key} ${value}`;
        break;
      }
    }
    const n = asNumber(value);
    if (n !== undefined && COLD.test(key) && n <= 0) {
      frost = `${key} ${round(n)}`;
      break;
    }
  }
  if (frost !== undefined) {
    warnings.push(`Frost risk: cold forecast (${frost}).`);
  }

  const harvestEntry = findEntry(
    fields,
    /harvest.*(due|end|deadline|close)|due.*harvest|harvestDay|harvestWindow|harvestDate/i,
  );
  const harvestSpan =
    harvestEntry === undefined ? undefined : daySpan(harvestEntry[1]);
  if (harvestSpan !== undefined) {
    const dueDay = harvestSpan.end ?? harvestSpan.start;
    const daysLeft = dueDay - currentDay;
    if (daysLeft < 0) {
      warnings.push(
        `Harvest window closed ${Math.abs(daysLeft)} day(s) ago (day ${dueDay}).`,
      );
    } else if (daysLeft <= HARVEST_WARNING_DAYS) {
      warnings.push(
        `Harvest window closes in ${daysLeft} day(s) (day ${dueDay}).`,
      );
    }
  }

  const removalSalvage = findNumber(fields, /^removal_salvageValueCents$/i);
  const removalNav = findNumber(fields, /^removal_navBasisCents$/i);
  const removalHaircut = findNumber(fields, /^removal_removalHaircutCents$/i);
  if (
    removalSalvage !== undefined ||
    removalNav !== undefined ||
    removalHaircut !== undefined
  ) {
    lines.push({
      label: 'Removal',
      value: [
        removalSalvage === undefined
          ? undefined
          : `salvage ${money(removalSalvage)}`,
        removalNav === undefined
          ? undefined
          : `NAV basis ${money(removalNav)}`,
        removalHaircut === undefined
          ? undefined
          : `haircut ${money(removalHaircut)}`,
      ]
        .filter((part): part is string => part !== undefined)
        .join(' · '),
    });
  }

  return {
    lines,
    warnings,
    ...(cropLoad === undefined ? {} : { cropLoadPct: cropLoad }),
    ...(cropLoadCap === undefined ? {} : { cropLoadTargetPct: cropLoadCap }),
  };
}

/** One row per record that reports a year or vintage, oldest first. */
export function vintageTimeline(
  records: readonly EntityRecordView[],
): VintageRow[] {
  const rows: VintageRow[] = [];
  for (const record of records) {
    const fields = asRecord(record.fields);
    const yearEntry = findEntry(fields, YEAR);
    const year = yearEntry === undefined ? undefined : asNumber(yearEntry[1]);
    if (year === undefined) continue;
    const status = asText(findEntry(fields, STATUS)?.[1]) ?? 'reported';
    const yieldValue = findNumber(fields, /yield|production/i);
    const priceEntry = findEntry(fields, /price/i);
    const price =
      priceEntry === undefined ? undefined : asNumber(priceEntry[1]);
    const advisory = fields['advisory'] === true || /advisory/i.test(status);
    rows.push({
      year,
      status,
      ...(yieldValue === undefined ? {} : { yield: yieldValue }),
      ...(price === undefined ? {} : { price }),
      ...(price === undefined || !/cents/i.test(priceEntry?.[0] ?? '')
        ? {}
        : { priceCents: true }),
      ...(advisory ? { advisory: true } : {}),
    });
  }
  return sortBy(rows, (row) => row.year);
}

/** Harvest and fruit lots with the fields the record actually reports. */
export function fruitLots(records: readonly EntityRecordView[]): FruitLot[] {
  const lots: FruitLot[] = [];
  for (const record of records) {
    const fields = asRecord(record.fields);
    const productId = asText(
      findEntry(
        fields,
        /^product(Id|_id)?$|^crop(Id|_id)?$|product|crop/i,
      )?.[1],
    );
    const hay = `${record.kind} ${record.id} ${record.label ?? ''} ${productId ?? ''}`;
    if (!FRUIT.test(hay)) continue;
    const quantity = findNumber(fields, /^(quantity|qty)$|quantity|qty/i);
    const unit = asText(findEntry(fields, /unit/i)?.[1]);
    const grade = asText(findEntry(fields, /^grade$|grade|quality/i)?.[1]);
    const valueCents = findNumber(fields, /value.*cents|cents.*value|^value$/i);
    const haircutPct = findNumber(fields, /haircut.*pct|provisional.*haircut/i);
    const unhaircutValueCents = findNumber(
      fields,
      /unhaircut.*cents|provisionalUnhaircutValueCents/i,
    );
    lots.push({
      id: record.id,
      ...(productId === undefined ? {} : { productId }),
      ...(quantity === undefined ? {} : { quantity }),
      ...(unit === undefined ? {} : { unit }),
      ...(grade === undefined ? {} : { grade }),
      ...(valueCents === undefined ? {} : { valueCents }),
      ...(fields['provisional'] === true ? { provisional: true } : {}),
      ...(haircutPct === undefined ? {} : { haircutPct }),
      ...(unhaircutValueCents === undefined ? {} : { unhaircutValueCents }),
    });
  }
  return lots;
}

/** Upcoming prune, thin and harvest windows with the days left. */
export function windowAlerts(
  records: readonly EntityRecordView[],
  currentDay: number,
  lookaheadDays: number = WINDOW_LOOKAHEAD_DAYS,
): WindowAlert[] {
  const alerts: WindowAlert[] = [];
  for (const record of records) {
    const fields = asRecord(record.fields);
    for (const [key, value] of Object.entries(fields)) {
      if (/^last/i.test(key)) continue;
      const match = key.match(WINDOW_KEY);
      if (match === null) continue;
      const span = daySpan(value);
      if (span === undefined) continue;
      const kind = (match[1] ?? match[2] ?? match[0] ?? '').toLowerCase();
      if (kind !== 'prune' && kind !== 'thin' && kind !== 'harvest') {
        continue;
      }
      // A window like prune 350-70 opens late in the year and closes in the
      // next one; raw day subtraction would drop it exactly while it is open.
      const state = workWindowState(
        {
          id: `${record.id}:${key}`,
          kind,
          label: record.label ?? record.id,
          startDay: span.start,
          endDay: span.end ?? span.start,
        },
        currentDay,
      );
      const late = state.open ? 0 : state.daysLate;
      if (!state.open) {
        const withinLookahead = state.daysLeft <= lookaheadDays;
        const recentlyClosed = late > 0 && late < WINDOW_LATE_DAYS;
        if (!withinLookahead && !recentlyClosed) continue;
      }
      alerts.push({
        id: `${record.id}:${key}`,
        window: kind,
        label: `${titleCase(kind)} · ${record.label ?? record.id}`,
        ...(span.end === undefined ? {} : { startDay: span.start }),
        dueDay: span.end ?? span.start,
        daysLeft: state.open ? state.daysLeft : state.nextCloseDay - currentDay,
        open: state.open,
        daysLate: late,
        wraps: state.wraps,
      });
    }
  }
  const ordered = sort(
    alerts,
    (left, right) =>
      left.daysLeft - right.daysLeft || left.label.localeCompare(right.label),
  );
  return ordered.map((alert, index) =>
    index === 0 ? { ...alert, earliest: true } : alert,
  );
}
