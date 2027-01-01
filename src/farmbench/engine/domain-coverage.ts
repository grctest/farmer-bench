/** Per-domain coverage of validators, profit levers and Night effects. */

// @lat: [[tools#Agent tools#Observations]]
import { activeDomains, domainCapabilityMap } from './active-domains.ts';
import { visibleProfitOpportunities } from './profit-opportunities.ts';
import {
  type StateInvariantContext,
  stateInvariantVerdicts,
} from './state/invariants.ts';
import type { FarmState } from './state/types.ts';

/** Hub verdict labels that validate each real optional domain. */
const DOMAIN_VALIDATORS: Readonly<Record<string, readonly string[]>> = {
  farm: [
    'soils',
    'field chemical',
    'crop stands',
    'tillage',
    'crop animal care',
    'work orders',
    'harvest summary',
    'harvest logistics',
    'harvest log',
    'foundation seams',
  ],
  livestock: [
    'livestock',
    'poultry',
    'predation',
    'herd work',
    'care ledgers',
    'conditions',
  ],
  apiary: ['livestock', 'apiary contracts'],
  bees: ['livestock', 'apiary contracts'],
  machinery: [
    'conditions',
    'foundation seams',
    'machine install seam',
    'structure references',
    'non negative',
  ],
  storage: [
    'structures',
    'storage assignments',
    'bin entry',
    'drying batch',
    'upkeep ledger',
    'conditions',
  ],
  manure: ['compliance', 'manure storage', 'manure storage mass conservation'],
  aquaculture: ['aquaculture', 'extended sub seams'],
};

/** Profit-lever ids that belong to each real domain. */
const DOMAIN_OPPORTUNITIES: Readonly<Record<string, readonly string[]>> = {
  farm: [
    'crop',
    'perennial',
    'protected_structure',
    'greenhouse',
    'postharvest_line',
    'forage',
    'terminate_intercrop',
    'graze_cover_crop',
    'soil_test',
    'precision',
    'beneficials',
    'programs',
    'apply_eqip_preapproval',
    'file_acreage_report',
    'close_program_documents',
    'plan',
    'tax',
    'land_enterprise',
    'energy',
    'agritourism',
    'digester',
    'risk_crop_policy',
    'risk_noncrop_policy',
    'risk_loss_claim',
    'risk_disaster_aid',
    'contract_sale',
    'hedge_futures',
    'options_hedge',
    'negotiation',
    'market_rhythm',
    'coop_capital',
    'custom_work',
    'custom_capacity',
    'automation',
    'processing',
    'value_added_line',
    'value_added_batch',
    'direct_sale',
    'flower_bunches',
    'specialty_sale',
    'sell_spot',
    'settle_elevator',
    'advice_sale',
    'sell_direct_channel',
    'sell_forage_byproduct',
    'sell_specialty_ip',
    'sell_certified_produce',
    'sell_power_export',
    'sell_ecosystem_credits',
    'apply_certification',
    'log_certification_record',
    'enroll_ecosystem_market_season',
    'verify_ecosystem_credits',
    'paid_weather_service',
    'buy_sensor',
    'scout_field_visit',
    'run_strip_trial',
  ],
  livestock: [
    'herd',
    'health',
    'dairy',
    'poultry',
    'wool',
    'livestock_processing',
    'bootstrap_herd',
    'sell_cull',
    'safety_training',
    'buy_ppe',
  ],
  apiary: ['bootstrap_apiary', 'bees', 'pollination_contract'],
  bees: ['bootstrap_apiary', 'bees', 'pollination_contract'],
  machinery: ['machinery_service', 'bootstrap_machine'],
  storage: ['storage', 'sell_structure'],
  manure: ['manure'],
  aquaculture: ['pond', 'pond_care'],
};

/** Domains whose Night pass mutates state on the shared tick. */
const DOMAIN_NIGHT_CAPABLE: Readonly<Record<string, boolean>> = {
  farm: true,
  livestock: true,
  apiary: true,
  bees: true,
  machinery: true,
  storage: true,
  manure: true,
  aquaculture: true,
};

/** One active-domain coverage row: validator, lever and Night seams. */
export interface DomainCoverageRow {
  readonly domain: string;
  readonly active: boolean;
  readonly validators: readonly string[];
  readonly validated: boolean;
  readonly opportunityIds: readonly string[];
  readonly opportunityCount: number;
  readonly nightCapable: boolean;
  readonly activationTool?: string;
  readonly note: string;
}

/** Completes per-domain coverage readout published with the observation. */
export interface DomainCoverageReport {
  readonly rows: readonly DomainCoverageRow[];
  readonly invariantVerdicts: {
    readonly total: number;
    readonly failed: readonly {
      readonly domain: string;
      readonly error: string;
    }[];
  };
  readonly lastAutomationNight: {
    readonly yearIndex: number;
    readonly day: number;
    readonly executionCount: number;
    readonly appliedCount: number;
  } | null;
}

export function domainCoverageReport(
  state: FarmState,
  context?: StateInvariantContext,
): DomainCoverageReport {
  const verdicts = stateInvariantVerdicts(state, context);
  const verdictByDomain = new Map(
    verdicts.map((verdict) => [verdict.domain, verdict] as const),
  );
  const availableIds = new Set(
    visibleProfitOpportunities(state).map((opportunity) => opportunity.id),
  );
  const capabilities = new Map(
    domainCapabilityMap(state).map(
      (capability) => [capability.domain, capability] as const,
    ),
  );
  const active = new Set(activeDomains(state));
  const rows = Object.keys(DOMAIN_NIGHT_CAPABLE).map((domain) => {
    const validatorDomains = DOMAIN_VALIDATORS[domain] ?? [];
    const opportunityIds = (DOMAIN_OPPORTUNITIES[domain] ?? []).filter((id) =>
      availableIds.has(id),
    );
    return {
      domain,
      active: active.has(domain),
      validators: validatorDomains,
      validated: validatorDomains.every(
        (label) => verdictByDomain.get(label)?.ok === true,
      ),
      opportunityIds,
      opportunityCount: opportunityIds.length,
      nightCapable: DOMAIN_NIGHT_CAPABLE[domain] === true,
      ...(capabilities.get(domain)?.activationTool === undefined
        ? {}
        : { activationTool: capabilities.get(domain)?.activationTool }),
      note: capabilities.get(domain)?.note ?? '',
    };
  });
  const lastNight = state.extendedSystems?.lastAutomationNight;
  return {
    rows,
    invariantVerdicts: {
      total: verdicts.length,
      failed: verdicts.flatMap((verdict) =>
        verdict.ok || verdict.error === undefined
          ? []
          : [{ domain: verdict.domain, error: verdict.error }],
      ),
    },
    lastAutomationNight:
      lastNight === undefined
        ? null
        : {
            yearIndex: lastNight.yearIndex,
            day: lastNight.day,
            executionCount: lastNight.executions.length,
            appliedCount: lastNight.executions.filter(
              (execution) => execution.applied,
            ).length,
          },
  };
}
