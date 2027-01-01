/** Derives the publicly active enterprise domains from farm state. */
import type { FarmState } from './state/types.ts';

// @lat: [[state-model#State model#Active domains]]
/** Optional enterprises and state seams derived from one farm state. */
export interface EnterpriseSeams {
  readonly apiary: boolean;
  readonly livestock: boolean;
  readonly aquaculture: boolean;
  readonly manure: boolean;
  readonly machinery: boolean;
  readonly storage: boolean;
  readonly land: boolean;
  readonly diversified: boolean;
  readonly ancillary: boolean;
  readonly postharvest: boolean;
  readonly landEnterprise: boolean;
  readonly risk: boolean;
  readonly marketSalePaths: boolean;
  readonly valueAdded: boolean;
  readonly coop: boolean;
}

/**
 * Shared seam predicates. Purpose: the observation's active-domain list and
 * the profit-opportunity relevance scorer must agree on what counts as an
 * active enterprise, so a domain the observation reports active can never have
 * its lever scored by a different predicate. Owner: engine/active-domains.ts.
 */
export function enterpriseSeams(state: FarmState): EnterpriseSeams {
  const extended = state.extendedSystems as unknown as
    | Record<string, unknown>
    | undefined;
  const pondCount =
    (extended?.['aquaculture'] as { ponds?: readonly unknown[] } | undefined)
      ?.ponds?.length ?? 0;
  return {
    apiary: state.apiary.length > 0,
    livestock: state.livestock.length > 0,
    aquaculture: pondCount > 0,
    manure:
      state.extendedSystems?.compliance?.manureManagementPlan?.initialFiledAt !==
      undefined,
    machinery: state.machinery.machines.length > 0,
    storage: state.structures.length > 0,
    land: state.land.parcels.some((parcel) => parcel.tenure === 'owned'),
    diversified: extended?.['diversified'] !== undefined,
    ancillary: extended?.['ancillary'] !== undefined,
    postharvest: (state.extendedSystems?.postharvest?.lines.length ?? 0) > 0,
    landEnterprise:
      (state.extendedSystems?.landEnterprises?.enrollments.length ?? 0) > 0,
    risk:
      (state.insurance?.policies.length ?? 0) > 0 ||
      (state.programsState?.applications.some((application) =>
        application.startsWith('noncrop_policy:'),
      ) ??
        false),
    marketSalePaths: state.extendedSystems?.marketSalePaths !== undefined,
    valueAdded: (state.extendedSystems?.valueAdded?.lines.length ?? 0) > 0,
    coop: extended?.['coop'] !== undefined,
  };
}

/** Returns whether a tool prerequisite domain is active in the state. */
export function hasDomain(state: FarmState, domain: string): boolean {
  return activeDomains(state).includes(domain);
}

/** Returns the enterprise domains activated by the current farm state. */
export function activeDomains(state: FarmState): readonly string[] {
  const seams = enterpriseSeams(state);
  const domains = ['farm'];
  if (seams.livestock) {
    domains.push('livestock');
  }
  if (seams.apiary) {
    domains.push('apiary', 'bees');
  }
  if (seams.machinery) {
    domains.push('machinery');
  }
  if (seams.storage) {
    domains.push('storage');
  }
  if (seams.manure) {
    domains.push('manure');
  }
  if (seams.aquaculture) {
    domains.push('aquaculture');
  }
  if (seams.land) {
    domains.push('land');
  }
  return domains;
}

/** Optional state domain and the evidence that proves it is configured. */
export interface DomainCapability {
  readonly domain: string;
  readonly enabled: boolean;
  readonly present: boolean;
  readonly note: string;
  /** Enabled tool call that flips an inactive domain on. */
  readonly activationTool?: string;
}

/** Capability map distinguishing intentionally absent state from misconfigured state. */
export function domainCapabilityMap(
  state: FarmState,
): readonly DomainCapability[] {
  const has = (domain: string): boolean =>
    activeDomains(state).includes(domain);
  // `present` is independent evidence that the seam holds usable records, so
  // an enabled domain whose state failed to populate is distinguishable from
  // one that was simply never activated.
  const apiaryPopulated =
    state.apiary.length > 0 &&
    state.apiary.every(
      (entry) => entry.colony.id.length > 0 && entry.colony.population > 0,
    );
  const ownedLandPopulated = state.land.parcels.some(
    (parcel) => parcel.tenure === 'owned' && parcel.acres > 0,
  );
  return [
    {
      domain: 'farm',
      enabled: true,
      present: true,
      note: 'base enterprise, always active',
    },
    {
      domain: 'livestock',
      enabled: has('livestock'),
      present:
        state.livestock.length > 0 &&
        state.livestock.every(
          (herd) => herd.speciesId.length > 0 && herd.head > 0,
        ),
      note: has('livestock') ? 'herd state present' : 'no active herd',
      activationTool: 'buy_livestock',
    },
    {
      domain: 'apiary',
      enabled: has('apiary'),
      present: apiaryPopulated,
      note: has('apiary') ? 'colonies present' : 'no active apiary',
      activationTool: 'manage_bees action=establish',
    },
    {
      domain: 'bees',
      enabled: has('bees'),
      present: apiaryPopulated,
      note: has('bees')
        ? 'hive work is served by the apiary domain'
        : 'activates with the apiary domain',
      activationTool: 'manage_bees action=establish',
    },
    {
      domain: 'machinery',
      enabled: has('machinery'),
      present: state.machinery.machines.length > 0,
      note: has('machinery') ? 'fleet present' : 'no active machinery',
      activationTool: 'buy_machine',
    },
    {
      domain: 'storage',
      enabled: has('storage'),
      present: state.structures.length > 0,
      note: has('storage') ? 'structures present' : 'no active structures',
      activationTool: 'build_structure',
    },
    {
      domain: 'manure',
      enabled: has('manure'),
      present:
        state.extendedSystems?.compliance?.manureManagementPlan
          ?.initialFiledAt !== undefined,
      note: has('manure') ? 'MMP filed' : 'no MMP filed',
      activationTool:
        'manage_manure action=register then file_report report_type=mmp',
    },
    {
      domain: 'aquaculture',
      enabled: has('aquaculture'),
      present: (state.extendedSystems?.aquaculture?.ponds ?? []).some(
        (pond) => pond.fieldId.length > 0 && pond.acres > 0,
      ),
      note: has('aquaculture')
        ? 'fish ponds present'
        : state.extendedSystems?.aquaculture !== undefined
          ? 'aquaculture seam present with no ponds; needs an owned field and ~400k cents/acre pond capital'
          : 'no aquaculture seam (legacy)',
      activationTool: 'buy_land then build_fish_pond',
    },
    {
      domain: 'land',
      enabled: has('land'),
      present: ownedLandPopulated,
      note: has('land') ? 'owned parcels present' : 'all parcels leased',
      activationTool: 'buy_land',
    },
    {
      domain: 'extendedSystems',
      enabled: state.extendedSystems !== undefined,
      present: state.extendedSystems !== undefined,
      note:
        state.extendedSystems === undefined
          ? 'legacy state intentionally omits extensions'
          : 'extended systems present',
    },
  ];
}

/** One enterprise's activation and state evidence for the coverage matrix. */
export interface EnterpriseCapabilityRow {
  readonly domain: string;
  readonly active: boolean;
  readonly present: boolean;
  readonly note: string;
}

/**
 * Per-enterprise capability rows covering every real enterprise domain,
 * including optional enterprises while inactive so a matrix can show an
 * inactive row honestly. A domain with no capability row of its own is present
 * exactly when it is active.
 */
export function enterpriseCapabilityReport(
  state: FarmState,
): readonly EnterpriseCapabilityRow[] {
  const active = new Set(activeDomains(state));
  const byDomain = new Map(
    domainCapabilityMap(state)
      .filter((capability) => capability.domain !== 'extendedSystems')
      .map((capability) => [capability.domain, capability] as const),
  );
  const domains = [...new Set([...active, ...byDomain.keys()])];
  return domains.map((domain) => {
    const capability = byDomain.get(domain);
    const isActive = active.has(domain);
    return {
      domain,
      active: isActive,
      present:
        capability === undefined
          ? isActive
          : capability.enabled && capability.present,
      note:
        capability?.note ??
        (domain === 'farm'
          ? 'base enterprise, always active'
          : domain === 'bees'
            ? 'hive work is served by the apiary domain'
            : 'active without a capability row'),
    };
  });
}
