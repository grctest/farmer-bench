/** Livestock, bees, and apiary tool entries: the single home for herd domains.
 *
 * Purpose: one-way dependency layout for the herd domains. These entry
 * modules re-export the domain tool arrays consumed by tools/registry.ts;
 * implementation modules in this directory import engine/catalog/core and
 * each other, never back into tools/registry/*. Owner: tools/livestock/.
 * Sync: adding a herd-domain tool means extending the arrays below (and the
 * inventory test), not creating a new top-level registry-*.ts file.
 */

// @lat: [[tool-plumbing#Tool plumbing#Apiary upkeep]]
export { apiaryToolEntries } from './apiary.ts';
export { beesToolEntries } from './bees.ts';
export { livestockToolEntries } from './livestock.ts';
