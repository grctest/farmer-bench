/** Derives the publicly active enterprise domains from farm state. */
import type { FarmState } from './state/types.ts';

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
  return domains;
}

/** Shared active enterprise domains constant used across active domains calculations. */
export const activeEnterpriseDomains = activeDomains;
