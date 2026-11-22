/** Generated closed fallback argument keys per registered tool (B-03 bridge).
 *
 * The large data lives in the adjacent minified JSON so the TypeScript module
 * stays small and reviewable. Regenerate both together with the tool-schema
 * migration script; explicit hand-written schemas remain the typed contract.
 */
import raw from './input-schema-fallbacks.json' with { type: 'json' };

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
/** Observed closed argument surface per tool. */
export const TOOL_ARG_KEYS_BY_NAME: Readonly<
  Record<string, readonly string[]>
> = raw.tools;

/** Handler argument keys added after the generated fallback table was cut. */
export const V3_HANDLER_ARG_KEYS: readonly string[] = [
  'certificateId',
  'certificate_id',
  'toPremisesId',
  'to_premises_id',
  'counterpartyId',
  'counterparty_id',
  'premisesId',
  'unreported',
  'standstillDays',
  'standstill_days',
  'pathogen',
  'severity',
  'indemnityRate',
  'indemnity_rate',
  'components',
  'rationId',
  'ration_id',
  'phase',
  'bunkCmPerHead',
  'bunk_cm_per_head',
  'troughSpaces',
  'flowLpm',
  'moldRisk',
  'transitionDays',
  'transition_days',
  'grainLotId',
  'grainKg',
  'proteinLotId',
  'mineralLotId',
  'heatedWater',
  'mapRef',
  'map_ref',
  'bufferM',
  'buffer_m',
  'rateCardId',
  'rate_card_id',
  'readBack',
  'read_back',
  'stopRule',
  'stop_rule',
  'documents',
  'documentIds',
  'collateralValueCents',
  'collateral_value_cents',
  'collateralId',
  'collateral_id',
  'whatIf',
  'filedDocuments',
  'receivablesCents',
  'inventoryCents',
  'haircutPct',
  'debtCents',
  'ebitdaCents',
  'maxRatio',
  'openBreaches',
  'election',
  'benchmarkRevenueCentsPerAcre',
  'spotCheck',
  'kind',
  'withdrawalTicks',
  'withdrawal_ticks',
  'doseMlPerHead',
  'dose_ml_per_head',
  'route',
  'durationDays',
  'vetScriptId',
  'tankTempC',
  'animalIds',
  'cohortId',
  'premiumChannel',
  'transportHours',
  'reserveCentsPerHead',
  'commissionBps',
  'yardageCentsPerHead',
  'shrinkPct',
  'bidSpreadFraction',
  'head_count',
  'quantity_kg',
  'quantityBu',
  'deliveryDay',
  'dest',
  'inspect',
  'priceCentsPerBu',
  'adult',
  'bred',
];

/** Broad closed key set used for generated-schema validation. */
export const ALL_TOOL_ARG_KEYS: readonly string[] = [
  ...new Set([...raw.all, ...V3_HANDLER_ARG_KEYS]),
];

/**
 * Argument keys shared by mutation handlers that the generated per-tool table
 * omits (many tools were recorded with the same small generic key set). They
 * are merged into every fallback schema so a native tool caller can express
 * the arguments the dispatcher already accepts.
 */
export const COMMON_TOOL_ARG_KEYS: readonly string[] = [
  ...V3_HANDLER_ARG_KEYS,
  'id',
  'field_id',
  'fieldId',
  'herd_id',
  'herdId',
  'animal_id',
  'animalId',
  'lot_id',
  'lotId',
  'inventoryLotId',
  'sourceLotId',
  'machine_id',
  'machineId',
  'implement_id',
  'implementId',
  'operator_id',
  'operatorId',
  'worker_id',
  'workerId',
  'colony_id',
  'colonyId',
  'bin_id',
  'binId',
  'zone_id',
  'zoneId',
  'crop_id',
  'cropId',
  'product_id',
  'productId',
  'inputProductId',
  'outputProductId',
  'supplier_id',
  'supplierId',
  'policy_id',
  'policyId',
  'contract_id',
  'contractId',
  'offerId',
  'hiveCount',
  'standPlanId',
  'waterCheckPassed',
  'distanceKm',
  'nightMove',
  'crewSize',
  'applicationId',
  'application_id',
  'order_id',
  'orderId',
  'lineId',
  'batchId',
  'yieldScore',
  'trainingSystem',
  'cropLoadPct',
  'assetId',
  'site',
  'siteId',
  'crop',
  'species',
  'speciesId',
  'product',
  'productId',
  'action',
  'focus',
  'channel',
  'mode',
  'unit',
  'unitStructure',
  'quantity',
  'quantityKg',
  'quantityL',
  'head',
  'headCount',
  'acres',
  'units',
  'rate',
  'rateCents',
  'priceCents',
  'salePriceCentsPerKg',
  'amountCents',
  'costCents',
  'fuelCents',
  'laborCents',
  'wearCents',
  'travelCents',
  'moisturePct',
  'coverageLevel',
  'insuredAcres',
  'callPct',
  'shares',
  'evidenceComplete',
  'deniedCents',
  'claimId',
  'eventId',
  'lossDay',
  'reportedDay',
  'appealDay',
  'yearIndex',
  'dueDay',
  'dueYearIndex',
  'scheduledDay',
  'startDay',
  'endDay',
  'fromDay',
  'toDay',
  'horizonDays',
  'windowDays',
  'daysLate',
  'completed',
  'clientId',
  'force',
  'notes',
  'reason',
  'description',
  'sessionId',
  'index',
  'feeCentsPerUnit',
  'cancelFeeCents',
  'filed',
  'inspectorSignoff',
  'weatherRecord',
];

/** Fallback argument keys for one tool, including the shared handler keys. */
export function fallbackArgKeysFor(name: string): readonly string[] {
  return [
    ...new Set([
      ...(TOOL_ARG_KEYS_BY_NAME[name] ?? ['action']),
      ...COMMON_TOOL_ARG_KEYS,
    ]),
  ].sort();
}

const NUMERIC_KEY_SUFFIX =
  /(?:cents|kg|km|mm|hours|days|acres|bu|lb|pct|year_index|year|day|count|qty|population|rate|speed|width|depth|pressure|temp|units)$/i;

/** Best-effort JSON Schema fragment for a generated argument key. */
export function toolArgSchema(key: string): Record<string, unknown> {
  if (key === 'dry_run') return { type: 'boolean' };
  if (key === 'action') return { type: 'string' };
  if (key.endsWith('Ids') || key.endsWith('_ids')) {
    return { type: 'array', items: { type: 'string' } };
  }
  if (key === 'id' || key.endsWith('Id') || key.endsWith('_id')) {
    return { type: 'string' };
  }
  if (NUMERIC_KEY_SUFFIX.test(key)) return { type: 'number' };
  return {};
}
