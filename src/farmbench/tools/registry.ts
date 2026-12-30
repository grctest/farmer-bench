/** Builds the canonical tool catalog and exposes lookup, phase filtering, and schema export. */
import { hasDomain } from '../engine/active-domains.ts';
import { enablingToolCoverageReport as enablingToolCoverageFromEngine } from '../engine/enabling-tool-aliases.ts';
import {
  assertRegisteredToolsInstalled,
  installRegisteredToolNames,
} from '../engine/enabling-tool-integrity.ts';
import { externalLaborAllowed } from '../engine/labour-management.ts';
import type { FarmState } from '../engine/state/types.ts';
import { withDryRunEntries } from './dry-run.ts';
import {
  ALL_TOOL_ARG_KEYS,
  ENV_READINESS_HANDLER_ARG_KEYS,
  ENV_TOOL_NAME_ALIASES,
  fallbackArgKeysFor,
  handlerArgSurfaceFor,
  TOOL_ARG_KEYS_BY_NAME,
  toolArgSchema,
} from './input-schema-fallbacks.ts';
import {
  apiaryToolEntries,
  beesToolEntries,
  livestockToolEntries,
} from './livestock/index.ts';
import { speciesForLivestockProduct } from './livestock/registry-livestock-sales.ts';
import { advancedReproductionToolEntries } from './registry/advanced-reproduction.ts';
import { advancedSystemsToolEntries } from './registry/advanced-systems.ts';
import { animalCareToolEntries } from './registry/animal-care.ts';
import { certificationToolEntries } from './registry/certification.ts';
import { clockToolEntries } from './registry/clock.ts';
import { communityToolEntries } from './registry/community.ts';
import { complianceToolEntries } from './registry/compliance.ts';
import {
  CONSULTATION_TOOL_ALIASES,
  consultationAliasToolEntries,
  consultationToolEntries,
} from './registry/consultation.ts';
import { cropAnimalExpansionToolEntries } from './registry/crop-animal-expansion.ts';
import { delegationToolEntries } from './registry/delegation.ts';
import { disasterAidToolEntries } from './registry/disaster-aid.ts';
import { diversificationToolEntries } from './registry/diversification.ts';
import { documentsToolEntries } from './registry/documents.ts';
import { emergencyResponseToolEntries } from './registry/emergency-response.ts';
import { eventsToolEntries } from './registry/events.ts';
import { farmPlanToolEntries } from './registry/farm-plan.ts';
import { farmSecurityToolEntries } from './registry/farm-security.ts';
import { fieldWorkToolEntries } from './registry/field-work.ts';
import { financeToolEntries } from './registry/finance.ts';
import { foodSafetyResidueLabToolEntries } from './registry/food-safety-residue-lab.ts';
import { foundationToolEntries } from './registry/foundation.ts';
import { greenhouseToolEntries } from './registry/greenhouse.ts';
import { gridToolEntries } from './registry/grid.ts';
import { harvestLogisticsToolEntries } from './registry/harvest-logistics.ts';
import { herdHealthToolEntries } from './registry/herd-health.ts';
import { herdWorkToolEntries } from './registry/herd-work.ts';
import { housingToolEntries } from './registry/housing.ts';
import { imageryToolEntries } from './registry/imagery.ts';
import { infoAdviceToolEntries } from './registry/info-advice.ts';
import { infoEconomyToolEntries } from './registry/info-economy.ts';
import { infoValueToolEntries } from './registry/info-value.ts';
import { infrastructureToolEntries } from './registry/infrastructure.ts';
import { inputsToolEntries } from './registry/inputs.ts';
import { insuranceToolEntries } from './registry/insurance.ts';
import { intercroppingToolEntries } from './registry/intercropping.ts';
import { laborToolEntries } from './registry/labor.ts';
import { laborPayrollToolEntries } from './registry/labor-payroll.ts';
import { laborPerformanceToolEntries } from './registry/labor-performance.ts';
import { landAuctionsToolEntries } from './registry/land-auctions.ts';
import { landEnterpriseToolEntries } from './registry/land-enterprises.ts';
import { leasesToolEntries } from './registry/leases.ts';
import { logisticsToolEntries } from './registry/logistics.ts';
import { machineryToolEntries } from './registry/machinery.ts';

export {
  CONTRACTOR_SERVICE_LABELS,
  getContractorMarketToolEntry,
  hireContractorToolEntry,
} from './registry/machinery.ts';

import { manureToolEntries } from './registry/manure.ts';
import { manureStorageToolEntries } from './registry/manure-storage.ts';
import { marketChannelsToolEntries } from './registry/market-channels.ts';
import { marketRhythmToolEntries } from './registry/market-rhythm.ts';
import { marketsToolEntries } from './registry/markets.ts';
import { specialtyMarketToolEntries } from './registry/markets-specialty.ts';
import { memoryToolEntries } from './registry/memory.ts';
import { observabilityToolEntries } from './registry/observability.ts';
import { observeToolEntries } from './registry/observe.ts';
import { operationsToolEntries } from './registry/operations.ts';
import { perennialBlockToolEntries } from './registry/perennial-blocks.ts';
import { poultryToolEntries } from './registry/poultry.ts';
import { predationToolEntries } from './registry/predation.ts';
import { profitLeversToolEntries } from './registry/profit-levers.ts';
import { programsToolEntries } from './registry/programs.ts';
import { quotesToolEntries } from './registry/quotes.ts';
import { recordsToolEntries } from './registry/records.ts';
import { schedulerToolEntries } from './registry/scheduler.ts';
import { shopToolEntries } from './registry/shop.ts';
import { soilAmendmentToolEntries } from './registry/soil-amendments.ts';
import { speciesHusbandryToolEntries } from './registry/species-husbandry.ts';
import { sprayerHygieneToolEntries } from './registry/sprayer-hygiene.ts';
import { storageToolEntries } from './registry/storage.ts';
import { structuresToolEntries } from './registry/structures.ts';
import { valueAddedToolEntries } from './registry/value-added-processing.ts';
import { waterToolEntries } from './registry/water.ts';
import { waterOpsToolEntries } from './registry/water-operations.ts';
import { wildlifeToolEntries } from './registry/wildlife.ts';
import { workWindowToolEntries } from './registry/work-windows.ts';
import { workforceToolEntries } from './registry/workforce.ts';
import type {
  OrderedToolDefinition,
  ToolDefinition,
} from './registry-types.ts';
import {
  isReadOnlyTool,
  isToolAvailableInPhase,
  PHASE_CODES,
  TOOL_ARG_ALIASES,
} from './registry-types.ts';
import { forageToolEntries } from './registry-work-order-forage.ts';

export type {
  ToolDefinition,
  ToolInvocationContext,
  ToolInvocationResult,
} from './registry-types.ts';
export { isToolAvailableInPhase } from './registry-types.ts';

/**
 * Foundation read tools live in registry/foundation.ts, the single truth for their
 * schemas and dispatch; its NOT_IMPLEMENTED branch is a placeholder fallback, not
 * live behavior.
 */
const orderedTools: readonly OrderedToolDefinition[] = [
  ...observeToolEntries,
  ...gridToolEntries,
  ...observabilityToolEntries,
  ...workWindowToolEntries,
  ...greenhouseToolEntries,
  ...shopToolEntries,
  ...marketRhythmToolEntries,
  ...harvestLogisticsToolEntries,
  ...herdWorkToolEntries,
  ...structuresToolEntries,
  ...infoAdviceToolEntries,
  ...infoEconomyToolEntries,
  ...infoValueToolEntries,
  ...eventsToolEntries,
  ...memoryToolEntries,
  ...consultationToolEntries,
  ...documentsToolEntries,
  ...recordsToolEntries,
  ...schedulerToolEntries,
  ...fieldWorkToolEntries,
  ...foodSafetyResidueLabToolEntries,
  ...wildlifeToolEntries,
  ...forageToolEntries,
  ...soilAmendmentToolEntries,
  ...sprayerHygieneToolEntries,
  ...perennialBlockToolEntries,
  ...intercroppingToolEntries,
  ...imageryToolEntries,
  ...landEnterpriseToolEntries,
  ...valueAddedToolEntries,
  ...housingToolEntries,
  ...manureToolEntries,
  ...manureStorageToolEntries,
  ...logisticsToolEntries,
  ...financeToolEntries,
  ...marketsToolEntries,
  ...quotesToolEntries,
  ...specialtyMarketToolEntries,
  ...marketChannelsToolEntries,
  ...certificationToolEntries,
  ...insuranceToolEntries,
  ...programsToolEntries,
  ...storageToolEntries,
  ...leasesToolEntries,
  ...complianceToolEntries,
  ...operationsToolEntries,
  ...infrastructureToolEntries,
  ...disasterAidToolEntries,
  ...emergencyResponseToolEntries,
  ...farmSecurityToolEntries,
  ...farmPlanToolEntries,
  ...speciesHusbandryToolEntries,
  ...poultryToolEntries,
  ...predationToolEntries,
  ...beesToolEntries,
  ...machineryToolEntries,
  ...laborToolEntries,
  ...laborPayrollToolEntries,
  ...laborPerformanceToolEntries,
  ...workforceToolEntries,
  ...delegationToolEntries,
  ...diversificationToolEntries,
  ...cropAnimalExpansionToolEntries,
  ...inputsToolEntries,
  ...clockToolEntries,
  ...livestockToolEntries,
  ...animalCareToolEntries,
  ...herdHealthToolEntries,
  ...communityToolEntries,
  ...apiaryToolEntries,
  ...waterToolEntries,
  ...waterOpsToolEntries,
  ...landAuctionsToolEntries,
  ...advancedSystemsToolEntries.filter(
    ({ tool }) => tool.name !== 'get_delegation_status',
  ),
  ...profitLeversToolEntries,
  ...advancedReproductionToolEntries,
  ...foundationToolEntries,
];

/**
 * Information-domain tools: the info-* registry modules plus the network,
 * observation and consultation reads. Purpose: the text prompt's 200-name
 * slice must never hide a tool whose job is discovery itself. Owner:
 * tools/registry.ts. Sync: extend when an information tool moves modules.
 */
export const INFORMATION_DOMAIN_TOOL_NAMES: ReadonlySet<string> = new Set([
  ...infoAdviceToolEntries.map((entry) => entry.tool.name),
  ...infoEconomyToolEntries.map((entry) => entry.tool.name),
  ...infoValueToolEntries.map((entry) => entry.tool.name),
  'get_info_network',
  'get_observation',
  'manage_consultation',
  'request_consultation',
]);

// @lat: [[tool-domains#Tool domains#Registry groups]]
/** Version of the exported tool-schema shape. Bump when input/output schema fields change. */
export const TOOL_SCHEMA_VERSION = 1;

const DRY_RUN_DOMAINS: ReadonlySet<string> = new Set([
  'machinery',
  'labor',
  'markets',
  'finance',
  'leases',
  'field_work',
  'livestock',
  'apiary',
  'storage',
  'operations',
  'scheduler',
]);

// @lat: [[tool-domains#Tool domains#Dry run]]
/** True when the named tool accepts the public dry_run preview flag. */
export function toolAcceptsDryRun(toolName: string): boolean {
  const tool = findTool(toolName);
  return tool !== undefined && DRY_RUN_DOMAINS.has(tool.domain);
}

/** Shared broad validation schema per domain (generated tools only). */
const VALIDATION_SCHEMAS = new Map<string, Record<string, unknown>>();

/** Returns the dispatch-only closed, typed schema for a generated tool. */
function validationSchemaFor(
  domain: string,
  closed = false,
): Record<string, unknown> {
  const cacheKey = `${domain}:${closed}`;
  const cached = VALIDATION_SCHEMAS.get(cacheKey);
  if (cached !== undefined) return cached;
  const schema = {
    type: 'object',
    ...(closed ? { additionalProperties: false } : {}),
    properties: {
      ...Object.fromEntries(
        VALIDATION_ARG_KEYS.map((key) => [key, toolArgSchema(key)]),
      ),
      ...(DRY_RUN_DOMAINS.has(domain) ? { dry_run: { type: 'boolean' } } : {}),
    },
  };
  VALIDATION_SCHEMAS.set(cacheKey, schema);
  return schema;
}

function argWords(value: string): string[] {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .map((word) => word.toLowerCase())
    .filter((word) => word.length > 2);
}

/**
 * One canonical key per alias group; snake_case wins when both forms exist.
 * Purpose: the provider sees one field per concept instead of every alias.
 * Owner: tools/registry.ts. Sync: TOOL_ARG_ALIASES stays the alias authority.
 * Hand-written schemas may explicitly declare both spellings; those survive
 * the collapse so the advertised surface matches the handler contract.
 */
function canonicalArgKeys(
  keys: readonly string[],
  preserve: ReadonlySet<string> = new Set(),
): string[] {
  const present = new Set(keys);
  const dropped = new Set<string>();
  for (const [snake, camel] of Object.entries(TOOL_ARG_ALIASES)) {
    if (present.has(snake) && present.has(camel) && !preserve.has(camel)) {
      dropped.add(camel);
    }
  }
  return keys.filter((key) => !dropped.has(key));
}

/** Argument keys every generated read-tool schema may keep. */
export const READ_ARG_ALLOWLIST: ReadonlySet<string> = new Set([
  'action',
  'category',
  'collectionDay',
  'cursor',
  'days',
  'detail',
  'eventId',
  'expired',
  'filter',
  'from_day',
  'fromDay',
  'include',
  'includeDeclaredTrigger',
  'includeProvenanceGapReport',
  'include_declared_trigger',
  'limit',
  'mode',
  'monthly',
  'offset',
  'query',
  'reserve_price_cents',
  'reservePriceCents',
  'section',
  'seed',
  'status',
  'to_day',
  'toDay',
  'year_index',
  'yearIndex',
  'zone_id',
  'zoneId',
]);

function isReadTool(tool: ToolDefinition): boolean {
  return (
    tool.readOnly === true ||
    /^(get_|list_|inspect_|view_|read_|status_?)/i.test(tool.name)
  );
}

/** Environmental arguments a handler records reading stay visible on reads. */
const ENV_READINESS_ARG_KEYS: ReadonlySet<string> = new Set(
  ENV_READINESS_HANDLER_ARG_KEYS,
);

/** Property budget for one generated read-tool schema. */
const READ_ARG_LIMIT = 16;

/** Keeps read-tool surfaces to identity, filtering, and paging arguments. */
function readToolArgKeys(
  tool: ToolDefinition,
  keys: readonly string[],
): string[] {
  const described = new Set(
    argWords(`${tool.description} ${tool.name}`).map((word) =>
      word.replace(/s$/, ''),
    ),
  );
  const recorded = handlerArgSurfaceFor(tool.name, { strict: true });
  const kept: string[] = [];
  for (const key of keys) {
    if (key === 'dry_run') continue;
    if (key === 'action') {
      if (/Actions?:/i.test(tool.description)) kept.push(key);
      continue;
    }
    if (READ_ARG_ALLOWLIST.has(key)) {
      kept.push(key);
      continue;
    }
    if (ENV_READINESS_ARG_KEYS.has(key) && recorded.has(key)) {
      kept.push(key);
      continue;
    }
    if (/(Id|Ids|_id|_ids)$/.test(key)) {
      const base = key.replace(/_ids?$/, '').replace(/Ids?$/, '');
      if (
        argWords(base).some((word) => described.has(word.replace(/s$/, '')))
      ) {
        kept.push(key);
      }
    }
  }
  if (kept.length <= READ_ARG_LIMIT) return kept;
  return kept.filter((key) => {
    if (READ_ARG_ALLOWLIST.has(key)) return true;
    if (ENV_READINESS_ARG_KEYS.has(key) && recorded.has(key)) return true;
    if (!/(Id|Ids|_id|_ids)$/.test(key)) return true;
    const base = key.replace(/_ids?$/, '').replace(/Ids?$/, '');
    const words = argWords(base).map((word) => word.replace(/s$/, ''));
    return words.length === 0 || words.every((word) => described.has(word));
  });
}

/** Keeps mutation-tool surfaces to described arguments plus the action verb. */
function mutationToolArgKeys(
  tool: ToolDefinition,
  keys: readonly string[],
): string[] {
  const described = new Set(
    argWords(`${tool.description} ${tool.name} ${tool.action}`).map((word) =>
      word.replace(/s$/, ''),
    ),
  );
  // A key the handler actually reads is always part of the surface, even when
  // the prose description does not happen to name it. Description-word
  // matching alone silently dropped real arguments (F23-04).
  const recorded = handlerArgSurfaceFor(tool.name, { strict: true });
  const kept: string[] = [];
  for (const key of keys) {
    if (key === 'dry_run') continue;
    if (key === 'action' || key === 'verb') {
      kept.push(key);
      continue;
    }
    if (recorded.has(key)) {
      kept.push(key);
      continue;
    }
    if (argWords(key).some((word) => described.has(word.replace(/s$/, '')))) {
      kept.push(key);
    }
  }
  return kept;
}

/** Validation schema that accepts both spellings of every exposed key. */
function aliasExpandedSchema(
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const properties =
    typeof schema['properties'] === 'object' && schema['properties'] !== null
      ? (schema['properties'] as Record<string, unknown>)
      : {};
  const expanded: Record<string, unknown> = { ...properties };
  for (const [key, property] of Object.entries(properties)) {
    const camel = TOOL_ARG_ALIASES[key];
    if (camel !== undefined) expanded[camel] = property;
    for (const [snake, alias] of Object.entries(TOOL_ARG_ALIASES)) {
      if (alias === key) expanded[snake] = property;
    }
  }
  return { ...schema, properties: expanded };
}

/** Closed migration schema for a tool without a hand-written input schema. */
function fallbackInputSchema(tool: ToolDefinition): Record<string, unknown> {
  const canonical = canonicalArgKeys(fallbackArgKeysFor(tool.name));
  const narrowed = isReadTool(tool)
    ? readToolArgKeys(tool, canonical)
    : mutationToolArgKeys(tool, canonical);
  const keys =
    narrowed.length === 0
      ? canonical.includes('action')
        ? ['action']
        : canonical.slice(0, 5)
      : narrowed;
  const readNumeric = new Set(['cursor', 'offset', 'limit']);
  const schemaFor = (key: string): Record<string, unknown> =>
    readNumeric.has(key) && isReadTool(tool)
      ? {
          type: 'integer',
          minimum: key === 'limit' ? 1 : 0,
          ...(key === 'limit' ? { maximum: 25 } : {}),
        }
      : toolArgSchema(key);
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      ...Object.fromEntries(keys.map((key) => [key, schemaFor(key)])),
      ...(DRY_RUN_DOMAINS.has(tool.domain) && !isReadTool(tool)
        ? { dry_run: { type: 'boolean' } }
        : {}),
    },
  };
}

/** Drops alias duplicates from a provider-facing property table. */
function canonicalizeProviderSchema(
  schema: Record<string, unknown>,
  preserve: ReadonlySet<string> = new Set(),
): Record<string, unknown> {
  const properties =
    typeof schema['properties'] === 'object' && schema['properties'] !== null
      ? (schema['properties'] as Record<string, unknown>)
      : {};
  const keep = new Set(canonicalArgKeys(Object.keys(properties), preserve));
  const required = Array.isArray(schema['required'])
    ? schema['required'].filter(
        (key): key is string => typeof key === 'string' && keep.has(key),
      )
    : undefined;
  return {
    ...schema,
    properties: Object.fromEntries(
      Object.entries(properties).filter(([key]) => keep.has(key)),
    ),
    ...(required === undefined ? {} : { required }),
  };
}

/** Required argument alternatives for high-value mutation tools (B-03). */
const REQUIRED_TOOL_ARGS: Readonly<
  Record<string, readonly (readonly string[])[]>
> = {
  donate: [['neighbourId', 'neighbour_id', 'recipient']],
  buy_livestock: [['speciesId', 'species']],
  report_grid_outage: [['days']],
  plant_field: [
    ['field_id', 'fieldId'],
    ['crop', 'cropId', 'crop_id'],
    ['seed_units', 'seedUnits'],
  ],
  spray_field: [
    ['field_id', 'fieldId'],
    ['product_id', 'productId'],
    ['rate_l_ac', 'rateLPerAc'],
  ],
  fertilise_field: [
    ['field_id', 'fieldId'],
    ['product_id', 'productId'],
    ['rate_lb_ac', 'rateLbPerAc', 'rateLbPerAcre'],
  ],
  apply_lime: [
    ['field_id', 'fieldId'],
    ['tonsPerAcre', 'rateTonsPerAcre', 'rate_t_ac', 'tons_per_acre'],
  ],
  harvest_field: [['field_id', 'fieldId']],
  hire_contractor: [
    ['service', 'operation'],
    ['fieldId', 'field_id'],
  ],
  irrigate_field: [
    ['field_id', 'fieldId'],
    ['mm', 'depthMm', 'depth_mm'],
  ],
  terminate_crop: [['field_id', 'fieldId']],
  create_lease: [['parcelId', 'parcel_id']],
  lease_pasture: [
    ['acres', 'animalUnitMonths', 'animal_unit_months'],
    [
      'rateCentsPerAcre',
      'rate_cents_per_acre',
      'rateCentsPerAum',
      'rate_cents_per_aum',
    ],
  ],
  bid_on_land_auction: [
    ['auctionId', 'auction_id'],
    ['bidCents', 'bidCentsPerAcre', 'bid'],
  ],
  settle_crop_share: [['leaseId', 'lease_id']],
  request_rent_renegotiation: [['leaseId', 'lease_id']],
  give_lease_notice: [['leaseId', 'lease_id']],
  terminate_lease: [['leaseId', 'lease_id']],
  record_isolation: [
    ['fieldId', 'field_id', 'lotId', 'lot_id'],
    ['distanceM', 'distance'],
  ],
  file_specialty_document: [
    ['contractId', 'contract_id'],
    ['document', 'doc', 'documentId'],
  ],
  appeal_contract_default: [
    ['buyer', 'buyerId'],
    ['evidence', 'evidenceType', 'notes', 'reason'],
  ],
  // Cross-wave provider-surface fixes: the handler already reads these spellings
  // through stringArgAny, so an empty call must fail as VALIDATION_ERROR with a
  // named path instead of reaching a domain UNKNOWN_* result.
  buy_water_right: [
    ['fieldId', 'field_id'],
    ['sourceId', 'source_id', 'source'],
  ],
  test_well: [['wellId', 'well_id', 'fieldId', 'field_id']],
  release_beneficials: [
    ['fieldId', 'field_id'],
    ['beneficialId', 'beneficial_id'],
  ],
  perform_species_chore: [['choreId', 'chore']],
  // Cross-cutting provider surfaces: these mutations read the named aliases at
  // the handler seam, so an incomplete empty call is a boundary validation
  // failure rather than a domain unknown-id result.
  open_option: [
    ['contractId', 'contract_id'],
    ['quantity'],
    ['strikeCentsPerUnit'],
  ],
  settle_option: [['positionId', 'position']],
  roll_forward_contract: [['positionId', 'position']],
  borrow_operating_line: [['amountCents', 'amount']],
  refinance_loan: [['loanId', 'loan_id']],
  request_credit: [['amountCents', 'amount']],
  file_lender_package: [['documents', 'doc', 'documentIds']],
  enroll_insurance: [['crop']],
  register_infrastructure_asset: [['assetId', 'asset_id'], ['kind']],
  inspect_infrastructure_asset: [['assetId', 'asset_id']],
  repair_infrastructure_asset: [['assetId', 'asset_id']],
  protect_flood_assets: [['assetId', 'asset_id']],
  buy_land: [['parcelId', 'parcel_id']],
  establish_perennial_block: [
    ['fieldId', 'field_id'],
    ['cropId', 'crop', 'crop_id'],
    ['trainingSystem', 'training_system'],
  ],
  thin_perennial_fruit: [['fieldId', 'field_id'], ['cropLoadPct']],
  prune_perennial_block: [['fieldId', 'field_id']],
  harvest_perennial_block: [['fieldId', 'field_id']],
  record_block_yield: [['fieldId', 'field_id']],
  remove_perennial_block: [['fieldId', 'field_id']],
  sell_spot: [['crop', 'cropId', 'crop_id']],
  share_equipment: [
    ['neighbourId', 'neighbour_id', 'counterpartyId', 'counterparty_id'],
  ],
  file_complaint: [
    ['neighbourId', 'neighbour_id', 'counterpartyId', 'counterparty_id'],
  ],
  respond_to_complaint: [
    ['complaintId', 'complaint_id', 'noticeId', 'notice_id'],
  ],
};

/**
 * Action-scoped required alternatives for multi-action tools.
 */
const CONDITIONAL_REQUIRED_TOOL_ARGS: Readonly<
  Record<
    string,
    readonly {
      readonly actions: readonly string[];
      readonly groups: readonly (readonly string[])[];
    }[]
  >
> = {
  manage_predation: [
    { actions: ['install'], groups: [['controlId', 'control_id']] },
  ],
  manage_consultation: [
    {
      actions: ['request'],
      groups: [
        ['specialistId', 'specialist_id'],
        ['topic', 'subject'],
        ['brief', 'question'],
      ],
    },
    {
      actions: ['apply_advice'],
      groups: [['consultationId', 'id', 'requestId']],
    },
    {
      actions: ['cancel', 'resolve_second_opinion'],
      groups: [['id', 'consultationId', 'requestId']],
    },
  ],
  manage_herd_work: [
    { actions: ['schedule'], groups: [['herdId', 'herd_id'], ['kind']] },
    {
      actions: ['weigh', 'trim', 'hoof_trim'],
      groups: [['sessionId', 'session_id']],
    },
    {
      actions: ['drench'],
      groups: [
        ['sessionId', 'session_id'],
        ['product', 'product_id'],
      ],
    },
  ],
};

/** Broad closed validation keys, including aliases the static sets omit. */
const VALIDATION_ARG_KEYS: readonly string[] = [
  ...new Set([
    ...ALL_TOOL_ARG_KEYS,
    ...Object.values(TOOL_ARG_KEYS_BY_NAME).flatMap((keys) => keys),
    ...Object.values(REQUIRED_TOOL_ARGS).flatMap((groups) => groups.flat()),
    ...Object.values(CONDITIONAL_REQUIRED_TOOL_ARGS).flatMap((rules) =>
      rules.flatMap((rule) => rule.groups.flat()),
    ),
    'strict',
    'strictLabelMode',
    'dry_run',
    'enforcePayback',
    'operator',
    'use',
  ]),
].sort();

/** Common aliases kept alongside required alternatives for activation inputs. */
const REQUIRED_ARG_EXTRAS: readonly string[] = [
  'field_id',
  'fieldId',
  'crop',
  'cropId',
  'crop_id',
  'seed_units',
  'seedUnits',
  'product_id',
  'productId',
  'rate_l_ac',
  'rateLPerAc',
  'rate_lb_ac',
  'rateLbPerAc',
  'rateLbPerAcre',
  'mm',
  'depthMm',
  'depth_mm',
  'machine_id',
  'machineId',
  'operator',
  'operator_id',
  'operatorId',
  'verb',
];

/**
 * Activation extras for one tool: only the alias families its required alternatives
 * name, so unread planting/spraying keys never reach lease, credit or termination tools.
 */
function requiredArgExtrasFor(name: string): readonly string[] {
  const groups = [
    ...(REQUIRED_TOOL_ARGS[name] ?? []),
    ...(CONDITIONAL_REQUIRED_TOOL_ARGS[name] ?? []).flatMap(
      (rule) => rule.groups,
    ),
  ];
  if (groups.length === 0) return [];
  const wanted = new Set(groups.flat());
  const inWantedFamily = (key: string): boolean => {
    if (wanted.has(key)) return true;
    const camel = TOOL_ARG_ALIASES[key];
    if (camel !== undefined && wanted.has(camel)) return true;
    for (const [snake, alias] of Object.entries(TOOL_ARG_ALIASES)) {
      if (alias === key && wanted.has(snake)) return true;
    }
    return false;
  };
  return REQUIRED_ARG_EXTRAS.filter(inWantedFamily);
}

/** JSON Schema conditional keywords, kept as constants for the linter. */
const IF_KEYWORD = 'if';
const THEN_KEYWORD = 'then';

/** Builds the `allOf` clauses that gate required keys on a tool action. */
function conditionalRequiredClauses(
  name: string,
  properties: Record<string, unknown>,
): readonly Record<string, unknown>[] {
  return (CONDITIONAL_REQUIRED_TOOL_ARGS[name] ?? []).map(
    ({ actions, groups }) => ({
      [IF_KEYWORD]: {
        anyOf: actions.map((action) => ({
          anyOf: [
            { required: ['action'], properties: { action: { const: action } } },
            { required: ['verb'], properties: { verb: { const: action } } },
          ],
        })),
      },
      [THEN_KEYWORD]: {
        allOf: groups.map((alternatives) => ({
          anyOf: alternatives.map((key) => ({
            required: [key],
            properties: { [key]: properties[key] ?? {} },
          })),
        })),
      },
    }),
  );
}

/** Adds closed required alternatives without duplicating property tables. */
function withRequiredArgs(
  tool: ToolDefinition,
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const name = tool.name;
  const required = REQUIRED_TOOL_ARGS[name];
  const conditional = CONDITIONAL_REQUIRED_TOOL_ARGS[name];
  if (required === undefined && conditional === undefined) return schema;
  const perTool = (schema['properties'] ?? {}) as Record<string, unknown>;
  const knownKeys = fallbackArgKeysFor(name);
  const conditionalKeys = (conditional ?? []).flatMap((rule) => [
    ...rule.groups.flat(),
    // The action literal selects a branch; it is not itself an argument key.
    ...rule.actions.flatMap(() => ['action', 'verb']),
  ]);
  const projected = [
    ...new Set([
      ...(required ?? []).flat(),
      ...conditionalKeys,
      ...knownKeys,
      ...requiredArgExtrasFor(name),
    ]),
  ];
  const keys = isReadTool(tool)
    ? [
        ...new Set([
          ...readToolArgKeys(tool, projected),
          ...(required ?? []).flat(),
          ...conditionalKeys,
        ]),
      ]
    : projected;
  const properties = Object.fromEntries(
    keys.map((key) => [key, perTool[key] ?? toolArgSchema(key)]),
  );
  return {
    ...schema,
    properties,
    allOf: [
      ...(required ?? []).map((alternatives) => ({
        anyOf: alternatives.map((key) => ({
          required: [key],
          properties: { [key]: properties[key] ?? {} },
        })),
      })),
      ...conditionalRequiredClauses(name, properties),
    ],
  };
}

/**
 * Adds the declared required alternatives to a hand-written schema without
 * replacing its authority table. Purpose: finance and option tools declare a
 * narrow schema but still need the same named-argument boundary check as the
 * generated surfaces. Owner: tools/registry.ts. Sync: the `allOf` clauses are
 * the same `REQUIRED_TOOL_ARGS` groups used for generated tools.
 */
function withDeclaredRequiredArgs(
  name: string,
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const groups = REQUIRED_TOOL_ARGS[name];
  const conditional = CONDITIONAL_REQUIRED_TOOL_ARGS[name];
  if (groups === undefined && conditional === undefined) return schema;
  const perTool = (schema['properties'] ?? {}) as Record<string, unknown>;
  const requiredKeys = [
    ...new Set([
      ...(groups ?? []).flat(),
      ...(conditional ?? []).flatMap((rule) => rule.groups.flat()),
    ]),
  ];
  const properties = {
    ...perTool,
    ...Object.fromEntries(
      requiredKeys
        .filter((key) => !(key in perTool))
        .map((key) => [key, toolArgSchema(key)]),
    ),
  };
  const coveredByGroups = new Set((groups ?? []).flat());
  const baseRequired = Array.isArray(schema['required'])
    ? schema['required'].filter(
        (key): key is string =>
          typeof key === 'string' && !coveredByGroups.has(key),
      )
    : undefined;
  return {
    ...schema,
    ...(baseRequired === undefined ? {} : { required: baseRequired }),
    properties,
    allOf: [
      ...((schema['allOf'] ?? []) as readonly unknown[]),
      ...(groups ?? []).map((alternatives) => ({
        anyOf: alternatives.map((key) => ({
          required: [key],
          properties: { [key]: properties[key] ?? {} },
        })),
      })),
      ...conditionalRequiredClauses(name, properties),
    ],
  };
}

// @lat: [[tools#Agent tools#Tool registry]]
// @lat: [[providers#Providers#Cross-cutting provider and observation]]
/** Shared tool registry constant used across registry calculations. */
export const TOOL_REGISTRY: readonly ToolDefinition[] = (() => {
  const sorted = [...orderedTools].sort(
    (left, right) => left.order - right.order,
  );
  const wrappedByName = new Map(
    withDryRunEntries(
      sorted.filter(({ tool }) => DRY_RUN_DOMAINS.has(tool.domain)),
    ).map((entry) => [entry.tool.name, entry.tool] as const),
  );
  return sorted.map(({ tool }) => {
    const wrapped = wrappedByName.get(tool.name) ?? tool;
    const acceptsDryRun = DRY_RUN_DOMAINS.has(wrapped.domain);
    const declaredSchema = wrapped.inputSchema as
      | Record<string, unknown>
      | undefined;
    const baseSchema =
      declaredSchema === undefined
        ? withRequiredArgs(wrapped, fallbackInputSchema(wrapped))
        : withDeclaredRequiredArgs(wrapped.name, declaredSchema);
    const declaredProperties =
      declaredSchema !== undefined &&
      typeof declaredSchema['properties'] === 'object' &&
      declaredSchema['properties'] !== null
        ? new Set(
            Object.keys(
              declaredSchema['properties'] as Record<string, unknown>,
            ),
          )
        : undefined;
    const inputSchema = canonicalizeProviderSchema(
      {
        title: `${wrapped.name}Input`,
        description: wrapped.description,
        ...baseSchema,
      },
      declaredProperties,
    );
    if (declaredSchema !== undefined) {
      return {
        ...wrapped,
        acceptsDryRun,
        inputSchema,
        validationInputSchema: aliasExpandedSchema(inputSchema),
      };
    }
    return REQUIRED_TOOL_ARGS[wrapped.name] === undefined &&
      CONDITIONAL_REQUIRED_TOOL_ARGS[wrapped.name] === undefined
      ? {
          ...wrapped,
          acceptsDryRun,
          inputSchema,
          validationInputSchema: isReadTool(wrapped)
            ? aliasExpandedSchema(inputSchema)
            : validationSchemaFor(wrapped.domain, true),
          inputSchemaGenerated: true,
        }
      : {
          ...wrapped,
          acceptsDryRun,
          inputSchema,
          validationInputSchema: isReadTool(wrapped)
            ? aliasExpandedSchema(inputSchema)
            : {
                ...validationSchemaFor(wrapped.domain, true),
                ...((inputSchema as Record<string, unknown>)['allOf'] ===
                undefined
                  ? {}
                  : {
                      allOf: (inputSchema as Record<string, unknown>)['allOf'],
                    }),
              },
          inputSchemaGenerated: true,
        };
  });
})();

/** Immutable name index; uniqueness is asserted at construction. */
const TOOL_BY_NAME: ReadonlyMap<string, ToolDefinition> = (() => {
  const index = new Map<string, ToolDefinition>();
  for (const tool of TOOL_REGISTRY) {
    if (index.has(tool.name)) {
      throw new Error(`duplicate tool name in registry: ${tool.name}`);
    }
    index.set(tool.name, tool);
  }
  return index;
})();

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
const ENV_ALIAS_TOOLS: ReadonlyMap<string, ToolDefinition> = (() => {
  const index = new Map<string, ToolDefinition>();
  for (const [alias, canonical] of Object.entries(ENV_TOOL_NAME_ALIASES)) {
    const tool = TOOL_BY_NAME.get(canonical);
    if (tool !== undefined) index.set(alias, { ...tool, name: alias });
  }
  return index;
})();

/**
 * One authority for advertised tool-name aliases.
 * Purpose: dispatch, enabling-tool hints and schema export resolve names
 * through the same table instead of independent maps. Owner: tools/registry.ts.
 * Sync: consultation aliases and `ENV_TOOL_NAME_ALIASES` remain the sources;
 * the perturbation suffix alias stays a provider-boundary transform.
 */
export const TOOL_NAME_ALIASES: Readonly<Record<string, string>> =
  Object.freeze({
    ...ENV_TOOL_NAME_ALIASES,
    ...CONSULTATION_TOOL_ALIASES,
  });

/** Resolves an advertised tool-name alias to its registered canonical name. */
export function resolveToolName(name: string): string {
  return TOOL_NAME_ALIASES[name] ?? name;
}

/** Alias tool definitions: same handlers and phases as their canonical tool. */
const ALIAS_TOOL_ENTRIES: readonly ToolDefinition[] = [
  ...consultationAliasToolEntries.map((entry) => entry.tool),
  ...ENV_ALIAS_TOOLS.values(),
];

const ALIAS_TOOL_BY_NAME: ReadonlyMap<string, ToolDefinition> = new Map(
  ALIAS_TOOL_ENTRIES.map((tool) => [tool.name, tool] as const),
);

/**
 * Single admission authority for tools the agent may see and call.
 * Purpose: `placeholder` and `agentSafe` are enforced here instead of being
 * no-op filters in separate layers. Owner: tools/registry.ts.
 */
export function isAgentAdmitted(tool: ToolDefinition): boolean {
  return tool.placeholder !== true && tool.agentSafe !== false;
}

// @lat: [[tools#Agent tools]]
/** Every provider-visible tool: admitted registry tools plus their aliases. */
export function providerVisibleTools(): readonly ToolDefinition[] {
  return [...TOOL_REGISTRY, ...ALIAS_TOOL_ENTRIES].filter(isAgentAdmitted);
}

// Publishes the live provider-visible name set for enabling-tool validation.
installRegisteredToolNames(providerVisibleTools());
// Fail closed at install time so an empty registry can never validate silently.
assertRegisteredToolsInstalled('tool registry construction');

/**
 * Immutable phase index (`'*'` tools belong to every phase). Reflection is a
 * dispatcher-level window: although many tools declare it, the session only
 * offers memory, `end_day` and `reflect` there, so this index intentionally
 * stays broader than the callable set.
 */
const TOOLS_BY_PHASE: ReadonlyMap<string, readonly ToolDefinition[]> = (() => {
  const phases = [
    'morning',
    'afternoon',
    'evening',
    'night',
    'reflection',
  ] as const;
  return new Map(
    phases.map((phase) => [
      phase,
      Object.freeze(
        TOOL_REGISTRY.filter((tool) => isToolAvailableInPhase(tool, phase)),
      ),
    ]),
  );
})();

/** Locates tool that matches the supplied criteria (O(1)). */
export function findTool(name: string): ToolDefinition | undefined {
  return (
    ALIAS_TOOL_BY_NAME.get(name) ?? TOOL_BY_NAME.get(resolveToolName(name))
  );
}

export { ENABLING_TOOL_NAME_ALIASES } from '../engine/enabling-tool-aliases.ts';

export function enablingToolCoverageReport(
  hintNames: readonly string[],
): import('../engine/enabling-tool-aliases.ts').EnablingToolCoverageReport {
  return enablingToolCoverageFromEngine(hintNames, (name) =>
    findTool(name) === undefined ? false : true,
  );
}

/** Returns the available tools in a stable order. */
export function listTools(): readonly ToolDefinition[] {
  return TOOL_REGISTRY;
}

/** Full phase names keyed by their published code, built once from PHASE_CODES. */
const PHASE_NAMES_BY_CODE: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(
    Object.entries(PHASE_CODES).map(([name, code]) => [code, name]),
  ),
);

/**
 * Selects registered tools whose phase declaration includes the requested phase.
 * Purpose: the phase index is keyed by full names while tool declarations and
 * phase-clock callers may carry the published codes. Owner: tools/registry.ts.
 * Sync: normalize codes through PHASE_NAMES_BY_CODE before the lookup so the
 * index and isToolAvailableInPhase agree on either spelling.
 */
export function toolsForPhase(phase: string): readonly ToolDefinition[] {
  return TOOLS_BY_PHASE.get(PHASE_NAMES_BY_CODE[phase] ?? phase) ?? [];
}

const LIVESTOCK_ONLY_TOOLS: ReadonlySet<string> = new Set([
  'schedule_sync_protocol',
  'transfer_embryo',
  'schedule_health_programme',
  'run_herd_diagnostic',
  'get_herd_health_status',
  'manage_herd_work',
  'mix_tmr',
  'sell_product',
  'send_to_processing',
]);

/** Filters registered tools by both phase and the current farm state. */
export function availableToolsForState(
  state: FarmState,
  phase: string,
): readonly ToolDefinition[] {
  const hasValueAddedInventory =
    state.inventory.some((lot) => lot.productId.startsWith('processed_')) ||
    (state.extendedSystems?.valueAdded?.lines.length ?? 0) > 0 ||
    (state.extendedSystems?.valueAdded?.batches.length ?? 0) > 0;
  const admitted = toolsForPhase(phase).filter((tool) => {
    if (!isAgentAdmitted(tool)) return false;
    if (tool.available !== undefined && !tool.available(state)) return false;
    if (
      tool.prerequisite !== undefined &&
      !hasDomain(state, tool.prerequisite)
    ) {
      return false;
    }
    if (tool.name === 'hire_contractor' && !externalLaborAllowed(state)) {
      return false;
    }
    if (!LIVESTOCK_ONLY_TOOLS.has(tool.name) || hasDomain(state, 'livestock')) {
      return true;
    }
    // An apiary-only farm still needs its honey outlet: extracted honey is a
    // livestock product and sell_product is the only working sale for it.
    if (tool.name === 'sell_product') {
      return (
        hasValueAddedInventory ||
        hasDomain(state, 'apiary') ||
        // A livestock-product lot outlives its herd: keep the outlet
        // reachable so raw milk or wool is never stranded.
        state.inventory.some(
          (lot) => speciesForLivestockProduct(lot.productId) !== null,
        )
      );
    }
    return false;
  });
  const admittedNames = new Set(admitted.map((tool) => tool.name));
  return [
    ...admitted,
    ...ALIAS_TOOL_ENTRIES.filter(
      (alias) =>
        isAgentAdmitted(alias) &&
        admittedNames.has(resolveToolName(alias.name)),
    ),
  ];
}

/** Registered tools minus gated placeholders; not phase or state aware. */
export function nonPlaceholderTools(): readonly ToolDefinition[] {
  return TOOL_REGISTRY.filter((tool) => tool.placeholder !== true);
}

/** One canonical provider/operator-facing tool view. */
export interface ToolView {
  readonly name: string;
  readonly description: string;
  readonly domain: string;
  readonly action: string;
  readonly phase: string;
  readonly inputSchema: Record<string, unknown>;
  readonly outputSchema?: Record<string, unknown>;
  readonly readOnly: boolean;
  readonly agentSafe: boolean;
  readonly placeholder: boolean;
}

/** Projects one registry definition into the shared tool view. */
export function toolViewFor(tool: ToolDefinition): ToolView {
  return {
    name: tool.name,
    description: tool.description,
    domain: tool.domain,
    action: tool.action,
    phase: tool.phase,
    inputSchema: tool.inputSchema ?? {
      type: 'object',
      additionalProperties: false,
    },
    ...(tool.outputSchema === undefined
      ? {}
      : { outputSchema: tool.outputSchema }),
    readOnly: isReadOnlyTool(tool),
    agentSafe: tool.agentSafe !== false,
    placeholder: tool.placeholder === true,
  };
}

/** Projected views for every registered tool (placeholder visibility explicit). */
export function toolViews(): readonly ToolView[] {
  return TOOL_REGISTRY.map(toolViewFor);
}

/** Provider-facing exclusion set: placeholder tools stay registered but hidden. */
export const PLACEHOLDER_TOOL_NAMES: ReadonlySet<string> = new Set(
  TOOL_REGISTRY.filter((tool) => tool.placeholder === true).map(
    (tool) => tool.name,
  ),
);

/** Static schema descriptors: the registry is immutable after module load. */
let SCHEMA_CACHE:
  | readonly {
      readonly name: string;
      readonly description: string;
      readonly domain: string;
      readonly action: string;
      readonly phase: string;
      readonly schemaVersion: number;
      readonly inputSchema: Record<string, unknown>;
      readonly outputSchema: Record<string, unknown>;
    }[]
  | null = null;

/** Emits a JSON Schema-like descriptor for every provider-visible tool. */
export function exportToolSchemas(): readonly {
  readonly name: string;
  readonly description: string;
  readonly domain: string;
  readonly action: string;
  readonly phase: string;
  /** Shape version of this descriptor; see TOOL_SCHEMA_VERSION. */
  readonly schemaVersion: number;
  readonly inputSchema: Record<string, unknown>;
  readonly outputSchema: Record<string, unknown>;
}[] {
  if (SCHEMA_CACHE !== null) return SCHEMA_CACHE;
  // Same admission authority as dispatch and the prompt: a name is exported
  // exactly when the provider-visible set admits it, aliases included.
  SCHEMA_CACHE = providerVisibleTools().map((tool) => ({
    name: tool.name,
    description: tool.description,
    domain: tool.domain,
    action: tool.action,
    phase: tool.phase,
    schemaVersion: TOOL_SCHEMA_VERSION,
    inputSchema: {
      // Every non-placeholder tool now has a closed schema. Hand-written
      // schemas keep their required/typed fields; generated migration schemas
      // reject unknown properties while the typed migration continues.
      ...(tool.inputSchema ?? {
        type: 'object',
        additionalProperties: false,
      }),
      title: `${tool.name}Input`,
      description: tool.description,
      ...(DRY_RUN_DOMAINS.has(tool.domain)
        ? {
            properties: {
              ...((tool.inputSchema?.['properties'] as Record<
                string,
                unknown
              >) ?? {}),
              dry_run: {
                type: 'boolean',
                description:
                  'When true, preview the invocation against isolated state without mutating the farm.',
              },
            },
          }
        : {}),
    },
    outputSchema: {
      title: `${tool.name}Output`,
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        code: { type: 'string' },
        data: {},
        stateHash: { type: 'string' },
        navCents: { type: 'number' },
      },
      required: ['ok', 'code'],
    },
  }));
  return SCHEMA_CACHE;
}
