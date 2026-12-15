/**
 * Livestock, bees, and apiary tool entries: the single home for herd domains.
 * Entry modules re-export the domain tool arrays consumed by tools/registry.ts;
 * implementation modules never import back into tools/registry/*.
 */

// @lat: [[tool-plumbing#Tool plumbing#Apiary upkeep]]
export { apiaryToolEntries } from './apiary.ts';
export { beesToolEntries } from './bees.ts';
export { livestockToolEntries } from './livestock.ts';
