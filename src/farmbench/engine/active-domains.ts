/** Derives the publicly active enterprise domains from farm state. */
import type { FarmState } from './state/types.ts';

// @lat: [[state-model#State model#Active domains]]
/** Returns whether a tool prerequisite domain is active in the state. */
export function hasDomain(state: FarmState, domain: string): boolean {
  return activeDomains(state).includes(domain);
}

/** Returns the enterprise domains activated by the current farm state. */
export function activeDomains(state: FarmState): readonly string[] {
  const domains = ['farm'];
  if (state.livestock.length > 0) {
    domains.push('livestock');
  }
  if (state.apiary.length > 0) {
    domains.push('apiary', 'bees');
  }
  if (state.machinery.machines.length > 0) {
    domains.push('machinery');
  }
  if (state.structures.length > 0) {
    domains.push('storage');
  }
  if (
    state.extendedSystems?.compliance?.manureManagementPlan?.initialFiledAt !==
    undefined
  ) {
    domains.push('manure');
  }
  if ((state.extendedSystems?.aquaculture?.ponds.length ?? 0) > 0) {
    domains.push('aquaculture');
  }
  return domains;
}

/** Shared active enterprise domains constant used across active domains calculations. */
export const activeEnterpriseDomains = activeDomains;

/** Optional state domain and the evidence that proves it is configured. */
export interface DomainCapability {
  readonly domain: string;
  readonly enabled: boolean;
  readonly present: boolean;
  readonly note: string;
}

/** Capability map distinguishing intentionally absent state from misconfigured state. */
export function domainCapabilityMap(
  state: FarmState,
): readonly DomainCapability[] {
  const has = (domain: string): boolean =>
    activeDomains(state).includes(domain);
  return [
    {
      domain: 'livestock',
      enabled: has('livestock'),
      present: Array.isArray(state.livestock),
      note: has('livestock') ? 'herd state present' : 'no herd state (legacy)',
    },
    {
      domain: 'apiary',
      enabled: has('apiary'),
      present: Array.isArray(state.apiary),
      note: has('apiary') ? 'colonies present' : 'no apiary state (legacy)',
    },
    {
      domain: 'machinery',
      enabled: has('machinery'),
      present: Array.isArray(state.machinery?.machines),
      note: has('machinery') ? 'fleet present' : 'no machines (legacy)',
    },
    {
      domain: 'storage',
      enabled: has('storage'),
      present: Array.isArray(state.structures),
      note: has('storage') ? 'structures present' : 'no structures (legacy)',
    },
    {
      domain: 'manure',
      enabled: has('manure'),
      present:
        state.extendedSystems?.compliance?.manureManagementPlan
          ?.initialFiledAt !== undefined,
      note: has('manure') ? 'MMP filed' : 'no MMP (legacy)',
    },
    {
      domain: 'aquaculture',
      enabled: has('aquaculture'),
      present: (state.extendedSystems?.aquaculture?.ponds.length ?? 0) > 0,
      note: has('aquaculture')
        ? 'fish ponds present'
        : state.extendedSystems?.aquaculture !== undefined
          ? 'aquaculture seam present with no ponds'
          : 'no aquaculture seam (legacy)',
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
 * Per-enterprise capability rows covering every real enterprise domain.
 *
 * Active domains come from the same state-derived list the observation
 * publishes; optional enterprises the capability map can describe while
 * inactive are included too, so a matrix can show an inactive row honestly.
 * A domain with no capability row of its own is present exactly when it is
 * active, because activation is itself derived from state presence.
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

/** Fails when an enabled domain lacks the state that proves it is configured. */
export function assertDomainCapabilities(state: FarmState): void {
  for (const capability of domainCapabilityMap(state)) {
    if (capability.enabled && !capability.present) {
      throw new Error(
        `enabled domain ${capability.domain} is not configured: ${capability.note}`,
      );
    }
  }
}
