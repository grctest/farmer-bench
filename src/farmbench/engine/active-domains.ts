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
