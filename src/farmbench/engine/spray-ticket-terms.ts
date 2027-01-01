/**
 * Spray-ticket terms: precision pays, vagueness costs, stop rules bite.
 * Consumes (never rewrites) the drift core via `applySprayDriftComplaints`;
 * wording/ID checks reuse `scoreTaskInstruction`, and seeded draws use
 * `rngPhaseCoordinate` on the registered `spray.coverage` stream.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import type { SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import { applySprayDriftComplaints } from './crop-interventions.ts';
import type { StrictPolicy } from './field-history.ts';
import type {
  SprayReadBack,
  SprayStopRule,
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import {
  type InstructionScore,
  scoreTaskInstruction,
  VAGUE_HOURS_MULTIPLIER,
} from './task-assignments.ts';
import {
  dailyWeather,
  type FieldWeatherProfile,
  fieldWeather,
} from './weather.ts';

type SprayTicketEffect = Extract<
  WorkOrderEffectData,
  { readonly kind: 'spray_field' }
>;

// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]
/** Precision fields a spray ticket can carry (T10); all optional. */
export const SPRAY_TICKET_PRECISION_FIELDS = [
  'mapRef',
  'bufferM',
  'stopRule',
  'rateCardId',
  'readBack',
] as const;

/** Drift-complaint odds factor for a complete ticket with confirmed read-back. */
export const SPRAY_TICKET_COMPLETE_DRIFT_FACTOR = 0.5;

/** Drift-complaint odds factor for a complete ticket without read-back. */
export const SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR = 0.75;

/** Hours a stopped spray pass costs to rebook (provisional; stopping cost). */
export const SPRAY_STOP_COST_HOURS = 2;

/** Provisional cost per rebook hour when a spray works through a stop cutoff. */
export const SPRAY_STOP_HOURLY_COST_CENTS = 1500;

/** Additional rebook hours per acre, so a breach tracks the pass it protects. */
export const SPRAY_STOP_ACRE_COST_HOURS = 0.05;

/** Upper bound on acre-scaled stop-breach rebook hours. */
export const SPRAY_STOP_COST_HOURS_CAP = 12;

/** Rebook hours for a worked-through cutoff, scaled modestly by field acres. */
export function sprayStopCostHours(acres: number): number {
  const scaled =
    SPRAY_STOP_COST_HOURS + Math.max(0, acres) * SPRAY_STOP_ACRE_COST_HOURS;
  return Math.round(Math.min(SPRAY_STOP_COST_HOURS_CAP, scaled) * 100) / 100;
}

/** Cap on vague-ticket rework hours drawn from the seeded stream. */
export const SPRAY_TICKET_REWORK_HOURS_CAP = 2;

/** How much of a ticket is filled in. */
export interface SprayTicketCompleteness {
  readonly presentCount: number;
  readonly total: number;
  readonly complete: boolean;
  readonly missing: readonly string[];
  readonly readBackConfirmed: boolean;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Documents and label constraints]]
/** Scores ticket completeness: read-back counts only when confirmed. */
export function sprayTicketCompleteness(
  effectData: SprayTicketEffect | undefined,
): SprayTicketCompleteness {
  const missing: string[] = [];
  if (effectData === undefined) {
    return {
      presentCount: 0,
      total: SPRAY_TICKET_PRECISION_FIELDS.length,
      complete: false,
      missing: [...SPRAY_TICKET_PRECISION_FIELDS],
      readBackConfirmed: false,
    };
  }
  if (
    effectData.mapRef === undefined ||
    effectData.mapRef.trim().length === 0
  ) {
    missing.push('mapRef');
  }
  if (effectData.bufferM === undefined) missing.push('bufferM');
  if (effectData.stopRule === undefined) missing.push('stopRule');
  if (
    effectData.rateCardId === undefined ||
    effectData.rateCardId.trim().length === 0
  ) {
    missing.push('rateCardId');
  }
  const readBackConfirmed = isReadBackConfirmed(effectData.readBack);
  if (!readBackConfirmed) missing.push('readBack');
  const total = SPRAY_TICKET_PRECISION_FIELDS.length;
  return {
    presentCount: total - missing.length,
    total,
    complete: missing.length === 0,
    missing,
    readBackConfirmed,
  };
}

/** True when the ticket carries a confirmed operator read-back. */
function isReadBackConfirmed(readBack: SprayReadBack | undefined): boolean {
  return readBack?.confirmed === true;
}

/** Serialises a ticket stop cutoff into chore-style stop-rule wording. */
export function formatSprayStopRule(rule: SprayStopRule): string {
  const parts: string[] = [];
  if (rule.windKphMax !== undefined) parts.push(`wind<=${rule.windKphMax}kph`);
  if (rule.rainRisk !== undefined) parts.push(`rain<=${rule.rainRisk}mm`);
  return parts.length === 0
    ? 'stop when the cutoff is exceeded'
    : parts.join(' ');
}

export interface SprayTicketInstructionScore extends InstructionScore {
  readonly code?: 'INCOMPLETE_TICKET';
  readonly complete?: boolean;
  readonly missing?: readonly string[];
  readonly enablingTool?: string;
  readonly advice?: string;
}

/**
 * A stop rule written into the instruction wording counts as the ticket's
 * cutoff: "stop when wind tops 20 kph" is a real cutoff even without a
 * structured `stopRule` field, so the wording drives the drift term.
 */
const SPRAY_STOP_RULE_IN_TEXT =
  /\bstop\b[^.]*\b(kph|km\/h|kmh|mph|mm|wind|rain|rainfall)\b/i;

export function sprayStopRuleFromInstruction(
  instructionText: string | undefined,
): string | undefined {
  const match = SPRAY_STOP_RULE_IN_TEXT.exec(instructionText ?? '');
  return match === null ? undefined : match[0].trim();
}

/**
 * Scores a spray ticket like a spray-guard chore: the order wording is the
 * instruction, the zone (else field) is the target, and the ticket cutoff is
 * the stop rule. `spray_guard` is critical, so a missing cutoff is
 * `no_stop_rule` exactly like an unwritten chore cutoff. A cutoff written in
 * the instruction wording satisfies the requirement when the structured
 * `stopRule` field is absent.
 */
export function scoreSprayTicketInstruction(input: {
  readonly instructionText?: string | undefined;
  readonly fieldId: string;
  readonly zoneId?: string | undefined;
  readonly effectData: SprayTicketEffect | undefined;
  readonly policy?: StrictPolicy;
}): SprayTicketInstructionScore {
  const score = scoreTaskInstruction({
    instructionText: input.instructionText ?? '',
    targetId: input.zoneId ?? input.fieldId,
    stopRule:
      input.effectData?.stopRule === undefined
        ? sprayStopRuleFromInstruction(input.instructionText)
        : formatSprayStopRule(input.effectData.stopRule),
    kind: 'spray_guard',
  });
  if (input.policy !== 'strict') return score;
  const completeness = sprayTicketCompleteness(input.effectData);
  if (completeness.complete) return { ...score, complete: true };
  return {
    ...score,
    complete: false,
    code: 'INCOMPLETE_TICKET',
    missing: completeness.missing,
    enablingTool: 'spray_field',
    advice: `complete the spray ticket fields: ${completeness.missing.join(', ')}`,
  };
}

/**
 * Drift-complaint odds multiplier from the ticket (additive term, applied
 * outside the drift core): complete + read-back halves the odds, a specified
 * ticket without read-back keeps three quarters, and a vague ticket carries
 * the chore-mirror rework cost (`VAGUE_HOURS_MULTIPLIER`).
 */
export function sprayTicketDriftMultiplier(input: {
  readonly instructionText?: string | undefined;
  readonly fieldId: string;
  readonly zoneId?: string | undefined;
  readonly effectData: SprayTicketEffect | undefined;
}): number {
  const completeness = sprayTicketCompleteness(input.effectData);
  if (completeness.complete && completeness.readBackConfirmed) {
    return SPRAY_TICKET_COMPLETE_DRIFT_FACTOR;
  }
  if (completeness.presentCount > 0) {
    return SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR;
  }
  const instruction = scoreSprayTicketInstruction(input);
  if (instruction.quality === 'specific') {
    return SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR;
  }
  return VAGUE_HOURS_MULTIPLIER;
}

/** Applies the ticket multiplier to a base complaint probability. */
export function applySprayTicketDriftTerm(input: {
  readonly baseProbability: number;
  readonly instructionText?: string | undefined;
  readonly fieldId: string;
  readonly zoneId?: string | undefined;
  readonly effectData: SprayTicketEffect | undefined;
}): {
  readonly baseProbability: number;
  readonly multiplier: number;
  readonly probability: number;
} {
  if (
    !Number.isFinite(input.baseProbability) ||
    input.baseProbability < 0 ||
    input.baseProbability > 1
  ) {
    throw new RangeError('base complaint probability must be within [0, 1]');
  }
  const multiplier = sprayTicketDriftMultiplier(input);
  return {
    baseProbability: input.baseProbability,
    multiplier,
    probability:
      Math.round(
        Math.max(0, Math.min(1, input.baseProbability * multiplier)) * 1000,
      ) / 1000,
  };
}

/**
 * Vague-ticket rework hours: specific tickets cost nothing; vague tickets
 * draw up to `SPRAY_TICKET_REWORK_HOURS_CAP` hours on the registered
 * `spray.coverage` stream, addressed by `rngPhaseCoordinate`.
 */
export function sprayTicketReworkHours(input: {
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly orderId: string;
  readonly vague: boolean;
}): number {
  if (!input.vague) return 0;
  const coordinate = rngPhaseCoordinate(
    input.yearIndex,
    'evening',
    'spray-ticket',
    input.orderId,
  );
  const draw = uniform(input.seed, 'spray.coverage', input.day, coordinate, 0);
  return Math.round(draw * SPRAY_TICKET_REWORK_HOURS_CAP * 100) / 100;
}

/** Observed field weather compared against a ticket stop cutoff. */
export interface SprayStopWeather {
  readonly windKph: number;
  readonly precipMm: number;
}

/**
 * Deterministic dry-hours estimate from the field's daily weather history.
 * Purpose: a binary `precipMm > 0 ? 0 : 48` gate cannot distinguish rain that
 * stopped yesterday from rain falling now, so the label checker and the
 * observation preview share this scan instead. Owner: spray-ticket-terms.
 */
export function dryHoursSinceRainFor(input: {
  readonly seed: string;
  readonly fieldId: string;
  readonly day: number;
  readonly profile?: FieldWeatherProfile;
}): number {
  for (let offset = 0; offset < 4; offset += 1) {
    const day = input.day - offset;
    if (day < 1) break;
    const local = fieldWeather(
      dailyWeather(input.seed, day),
      input.seed,
      input.fieldId,
      day,
      input.profile,
    );
    if (local.precipMm > 0) return offset * 24;
  }
  return 72;
}

/** Reads the observed field weather for a stop-cutoff comparison. */
export function weatherForSprayStop(input: {
  readonly seed: string;
  readonly fieldId: string;
  readonly day: number;
  readonly profile?: FieldWeatherProfile;
}): SprayStopWeather {
  const local = fieldWeather(
    dailyWeather(input.seed, input.day),
    input.seed,
    input.fieldId,
    input.day,
    input.profile,
  );
  return { windKph: local.windMs * 3.6, precipMm: local.precipMm };
}

/** Stop-cutoff comparison for a ticket: exceeding the cutoff means stop. */
export function sprayStopBreach(input: {
  readonly effectData: SprayTicketEffect | undefined;
  readonly weather: SprayStopWeather;
}): { readonly breached: boolean; readonly reasons: readonly string[] } {
  const rule = input.effectData?.stopRule;
  if (rule === undefined) return { breached: false, reasons: [] };
  const reasons: string[] = [];
  if (
    rule.windKphMax !== undefined &&
    input.weather.windKph > rule.windKphMax
  ) {
    reasons.push('wind');
  }
  if (rule.rainRisk !== undefined && input.weather.precipMm > rule.rainRisk) {
    reasons.push('rain');
  }
  return { breached: reasons.length > 0, reasons };
}

/**
 * Prices a worked-through stop breach: records one `spray_stop_breach`
 * violation per field/day (the single owner the Night sweep dedupes against)
 * and routes into `applySprayDriftComplaints`. Stopping instead costs
 * `SPRAY_STOP_COST_HOURS` rebook hours; a clean ticket returns the state
 * untouched.
 */
export function priceSprayStopBreach(input: {
  readonly state: FarmState;
  readonly order: WorkOrderState;
  readonly field: FarmState['fields'][number];
  readonly effectData: SprayTicketEffect;
  readonly completedClock: SimClock;
  readonly seed: string | undefined;
  readonly weather?: SprayStopWeather | undefined;
  readonly driftMultiplier?: number | undefined;
}): {
  readonly breached: boolean;
  readonly reasons: readonly string[];
  readonly state: FarmState;
  readonly stopCostHours: number;
} {
  const weather =
    input.weather ??
    (input.seed === undefined
      ? { windKph: 0, precipMm: 0 }
      : weatherForSprayStop({
          seed: input.seed,
          fieldId: input.field.id,
          day: input.completedClock.day,
        }));
  const breach = sprayStopBreach({ effectData: input.effectData, weather });
  if (!breach.breached) {
    return {
      breached: false,
      reasons: breach.reasons,
      state: input.state,
      stopCostHours: 0,
    };
  }
  // One breach, one violation: the stop-breach kind is the single owner and
  // `recordSprayStopBreachViolations` (Night) dedupes on the same field/day.
  const alreadyRecorded = (
    input.state.extendedSystems?.compliance?.violations ?? []
  ).some(
    (entry) =>
      entry.kind === 'spray_stop_breach' &&
      entry.day === input.completedClock.day &&
      entry.fieldId === input.order.fieldId,
  );
  const flagged = alreadyRecorded
    ? input.state
    : recordViolation(input.state, {
        kind: 'spray_stop_breach',
        fieldId: input.order.fieldId,
        day: input.completedClock.day,
        yearIndex: input.completedClock.yearIndex,
      });
  const routed = applySprayDriftComplaints(
    flagged,
    input.order,
    input.field,
    input.effectData,
    input.completedClock,
    input.seed,
    input.driftMultiplier,
  );
  return {
    breached: true,
    reasons: breach.reasons,
    state: routed,
    stopCostHours: sprayStopCostHours(input.field.acres),
  };
}

/** Spray ticket as fed into the inspection packet (zoneId passes through). */
export interface SprayTicketAuditInput {
  readonly orderId: string;
  readonly fieldId: string;
  readonly zoneId?: string;
  readonly complete: boolean;
  readonly readBackConfirmed: boolean;
  readonly fieldsPresent: number;
}

/** Builds audit inputs from spray orders (zoneId passes through where present). */
export function sprayTicketsForAudit(
  orders: readonly WorkOrderState[],
): SprayTicketAuditInput[] {
  const tickets: SprayTicketAuditInput[] = [];
  for (const order of orders) {
    if (order.effectData?.kind !== 'spray_field') continue;
    const completeness = sprayTicketCompleteness(order.effectData);
    tickets.push({
      orderId: order.id,
      fieldId: order.fieldId,
      ...(order.zoneId === undefined ? {} : { zoneId: order.zoneId }),
      complete: completeness.complete,
      readBackConfirmed: completeness.readBackConfirmed,
      fieldsPresent: completeness.presentCount,
    });
  }
  return tickets;
}

/** Packet-level spray summary: complete tickets lift (+1), blank tickets drag (-1). */
export function sprayTicketAuditLift(
  tickets: readonly SprayTicketAuditInput[],
): {
  readonly total: number;
  readonly complete: number;
  readonly readBackConfirmed: number;
  readonly zoned: number;
  readonly lift: number;
} {
  let complete = 0;
  let readBackConfirmed = 0;
  let zoned = 0;
  let blank = 0;
  for (const ticket of tickets) {
    if (ticket.complete) complete += 1;
    if (ticket.readBackConfirmed) readBackConfirmed += 1;
    if (ticket.zoneId !== undefined) zoned += 1;
    if (ticket.fieldsPresent === 0) blank += 1;
  }
  return {
    total: tickets.length,
    complete,
    readBackConfirmed,
    zoned,
    lift: complete - blank,
  };
}

/** Optional ticket fields extracted from a spray creation input. */
export interface ExtractedSprayTicket {
  readonly mapRef?: string;
  readonly bufferM?: number;
  readonly stopRule?: SprayStopRule;
  readonly rateCardId?: string;
  readonly readBack?: SprayReadBack;
}

/** Ticket extraction failure (malformed ticket refuses, per Clarkson rule). */
export interface SprayTicketError {
  readonly code: string;
  readonly data: unknown;
}

function ticketRefuse(
  field: string,
  reason: string,
): { readonly ticket?: undefined; readonly error: SprayTicketError } {
  return {
    error: { code: 'VALIDATION_ERROR', data: { field, reason } },
  };
}

/** First non-empty string among aliases (tools stringArgAny equivalent). */
function firstString(
  input: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const value = input[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return '';
}

/** Parses the optional spray stop cutoff; malformed cutoffs refuse. */
function parseSprayStopRule(raw: unknown): {
  readonly rule?: SprayStopRule;
  readonly error?: SprayTicketError;
} {
  if (raw === undefined || raw === null) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return ticketRefuse('stopRule', 'ticket stop rule must be an object');
  }
  const record = raw as Record<string, unknown>;
  const windRaw =
    record['windKphMax'] ??
    record['wind_kph_max'] ??
    record['windMaxKph'] ??
    undefined;
  const rainRaw =
    record['rainRisk'] ??
    record['rain_risk'] ??
    record['rainMmMax'] ??
    undefined;
  if (
    (windRaw !== undefined &&
      (typeof windRaw !== 'number' || !Number.isFinite(windRaw))) ||
    (rainRaw !== undefined &&
      (typeof rainRaw !== 'number' || !Number.isFinite(rainRaw)))
  ) {
    return ticketRefuse('stopRule', 'ticket stop cutoffs must be finite');
  }
  if (
    (typeof windRaw === 'number' && windRaw < 0) ||
    (typeof rainRaw === 'number' && rainRaw < 0)
  ) {
    return ticketRefuse('stopRule', 'ticket stop cutoffs must be non-negative');
  }
  if (windRaw === undefined && rainRaw === undefined) return {};
  return {
    rule: {
      ...(typeof windRaw === 'number' ? { windKphMax: windRaw } : {}),
      ...(typeof rainRaw === 'number' ? { rainRisk: rainRaw } : {}),
    },
  };
}

/** Parses the optional operator read-back; malformed read-backs refuse. */
function parseSprayReadBack(raw: unknown): {
  readonly readBack?: SprayReadBack;
  readonly error?: SprayTicketError;
} {
  if (raw === undefined || raw === null) return {};
  if (typeof raw === 'boolean') return { readBack: { confirmed: raw } };
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return ticketRefuse(
      'readBack',
      'ticket read-back must be a boolean or object',
    );
  }
  const record = raw as Record<string, unknown>;
  const confirmed = record['confirmed'];
  if (typeof confirmed !== 'boolean') {
    return ticketRefuse(
      'readBack',
      'ticket read-back needs a confirmed boolean',
    );
  }
  const dayRaw =
    record['day'] ?? record['atDay'] ?? record['at_day'] ?? undefined;
  if (
    dayRaw !== undefined &&
    (!Number.isSafeInteger(dayRaw) || (dayRaw as number) < 1)
  ) {
    return ticketRefuse('readBack', 'read-back day must be a day');
  }
  const byRaw =
    record['operatorId'] ?? record['by'] ?? record['operator_id'] ?? '';
  const by =
    typeof byRaw === 'string' && byRaw.trim().length > 0
      ? byRaw.trim()
      : undefined;
  return {
    readBack: {
      confirmed,
      ...(typeof dayRaw === 'number' ? { day: dayRaw } : {}),
      ...(by === undefined ? {} : { operatorId: by }),
    },
  };
}

/**
 * Extracts the optional T10 spray ticket (all optional: blank tickets book
 * and run untouched). Moved out of registry-work-orders.ts so the registry
 * stays under the 1,250-line file-size gate; behavior identical.
 */
export function extractSprayTicketFields(
  input: Record<string, unknown>,
):
  | { readonly ticket: ExtractedSprayTicket; readonly error?: undefined }
  | { readonly ticket?: undefined; readonly error: SprayTicketError } {
  const mapRefRaw = firstString(input, 'mapRef', 'map_ref').trim();
  const rateCardRaw = firstString(input, 'rateCardId', 'rate_card_id').trim();
  const bufferRaw =
    input['bufferM'] ?? input['buffer_m'] ?? input['buffer'] ?? undefined;
  if (
    bufferRaw !== undefined &&
    (typeof bufferRaw !== 'number' || !Number.isFinite(bufferRaw))
  ) {
    return ticketRefuse('bufferM', 'ticket buffer must be finite');
  }
  if (typeof bufferRaw === 'number' && bufferRaw < 0) {
    return ticketRefuse('bufferM', 'ticket buffer must be non-negative');
  }
  const stopRuleParsed = parseSprayStopRule(
    input['stopRule'] ?? input['stop_rule'] ?? undefined,
  );
  if (stopRuleParsed.error !== undefined)
    return { error: stopRuleParsed.error };
  const readBackParsed = parseSprayReadBack(
    input['readBack'] ?? input['read_back'] ?? undefined,
  );
  if (readBackParsed.error !== undefined)
    return { error: readBackParsed.error };
  return {
    ticket: {
      ...(mapRefRaw.length === 0 ? {} : { mapRef: mapRefRaw }),
      ...(typeof bufferRaw === 'number' && bufferRaw >= 0
        ? { bufferM: bufferRaw }
        : {}),
      ...(stopRuleParsed.rule === undefined
        ? {}
        : { stopRule: stopRuleParsed.rule }),
      ...(rateCardRaw.length === 0 ? {} : { rateCardId: rateCardRaw }),
      ...(readBackParsed.readBack === undefined
        ? {}
        : { readBack: readBackParsed.readBack }),
    },
  };
}

/** Effect-data partial for an extracted ticket (spread at creation). */
export function sprayTicketEffectFields(
  ticket: ExtractedSprayTicket,
): Pick<
  Extract<WorkOrderEffectData, { readonly kind: 'spray_field' }>,
  'mapRef' | 'bufferM' | 'stopRule' | 'rateCardId' | 'readBack'
> {
  return {
    ...(ticket.mapRef === undefined ? {} : { mapRef: ticket.mapRef }),
    ...(ticket.bufferM === undefined ? {} : { bufferM: ticket.bufferM }),
    ...(ticket.stopRule === undefined ? {} : { stopRule: ticket.stopRule }),
    ...(ticket.rateCardId === undefined
      ? {}
      : { rateCardId: ticket.rateCardId }),
    ...(ticket.readBack === undefined ? {} : { readBack: ticket.readBack }),
  };
}

/** Published ceiling for a caller-supplied ticket buffer, in metres. */
export const SPRAY_TICKET_BUFFER_MAX_M = 60;

/**
 * Reconciles a caller ticket buffer with the product's label buffer and the
 * field's neighbour geometry: a ticket may widen retention but never past the
 * published field-scale ceiling, and never below the label's required setback.
 * An uncapped `bufferM` would otherwise both score as "complete" and put every
 * neighbour inside the buffer, zeroing drift exposure; a shaved buffer would
 * undercut the label setback the geometry uses.
 */
export function reconcileSprayTicketBuffer(input: {
  readonly requestedM: number | undefined;
  readonly productId: string;
  readonly maxNeighbourDistanceM?: number | undefined;
}): {
  readonly bufferM?: number;
  readonly labelBufferM: number;
  readonly clamped: boolean;
} {
  const labelBufferM = CROP_PROTECTION_LABELS[input.productId]?.bufferM ?? 0;
  if (input.requestedM === undefined) {
    return { labelBufferM, clamped: false };
  }
  const ceiling =
    input.maxNeighbourDistanceM === undefined
      ? SPRAY_TICKET_BUFFER_MAX_M
      : Math.min(SPRAY_TICKET_BUFFER_MAX_M, input.maxNeighbourDistanceM);
  const bounded = Math.max(labelBufferM, Math.min(input.requestedM, ceiling));
  return {
    bufferM: bounded,
    labelBufferM,
    clamped: bounded !== input.requestedM,
  };
}
