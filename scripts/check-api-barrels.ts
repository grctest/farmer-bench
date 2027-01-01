/**
 * Read-only gate that keeps the public entry points in agreement.
 *
 * `api:check` inspects only `index.ts`, so reciprocal drift between the root,
 * the engine-only surface, and the operational surface can ship unnoticed.
 * This check compares runtime export-name sets and never writes artifacts.
 */

import * as root from '../src/farmbench/index.ts';
import * as ops from '../src/farmbench/ops-surface.ts';
import * as engineFacet from '../src/farmbench/public/engine.ts';
import * as opsConfig from '../src/farmbench/public/ops-config.ts';
import * as opsRunner from '../src/farmbench/public/ops-runner.ts';
import * as opsSeason from '../src/farmbench/public/ops-season.ts';
import * as opsTools from '../src/farmbench/public/ops-tools.ts';
import * as opsValidity from '../src/farmbench/public/ops-validity.ts';
import * as engineOnly from '../src/farmbench/public-engine.ts';

/** Runtime export names of a module namespace, as a set. */
function exportNames(module: object): Set<string> {
  return new Set(Object.keys(module));
}

/** Names present in `left` but absent from `right`. */
function difference(left: Set<string>, right: Set<string>): string[] {
  return [...left].filter((name) => !right.has(name)).sort();
}

const rootKeys = exportNames(root);
const engineOnlyKeys = exportNames(engineOnly);
const opsKeys = exportNames(ops);
const engineFacetKeys = exportNames(engineFacet);

const engineOnlyExtra = difference(engineOnlyKeys, engineFacetKeys);
const engineFacetExtra = difference(engineFacetKeys, engineOnlyKeys);
const opsExtra = difference(opsKeys, rootKeys);
const opsFacingKeys = new Set([
  ...exportNames(opsConfig),
  ...exportNames(opsRunner),
  ...exportNames(opsSeason),
  ...exportNames(opsTools),
  ...exportNames(opsValidity),
]);
const opsMissing = difference(
  new Set([...opsFacingKeys].filter((name) => rootKeys.has(name))),
  opsKeys,
);
const opsFacets: readonly [string, object][] = [
  ['public/ops-config.ts', opsConfig],
  ['public/ops-runner.ts', opsRunner],
  ['public/ops-season.ts', opsSeason],
  ['public/ops-tools.ts', opsTools],
  ['public/ops-validity.ts', opsValidity],
];
const facetDrift: { readonly facet: string; readonly missing: string[] }[] = [];
for (const [facet, module] of opsFacets) {
  const facetKeys = exportNames(module);
  const missing = [
    ...difference(facetKeys, opsKeys).map(
      (name) => `${name} (missing from ops-surface.ts)`,
    ),
    ...difference(facetKeys, rootKeys).map(
      (name) => `${name} (missing from index.ts)`,
    ),
  ];
  if (missing.length > 0) facetDrift.push({ facet, missing });
}
let failed = false;

if (engineOnlyExtra.length > 0 || engineFacetExtra.length > 0) {
  failed = true;
  console.error('public-engine.ts and public/engine.ts export sets differ:');
  for (const name of engineOnlyExtra)
    console.error(`  only in public-engine.ts: ${name}`);
  for (const name of engineFacetExtra)
    console.error(`  only in public/engine.ts: ${name}`);
}

if (opsExtra.length > 0) {
  failed = true;
  console.error('ops-surface.ts exports missing from index.ts:');
  for (const name of opsExtra) console.error(`  - ${name}`);
}

if (opsMissing.length > 0) {
  failed = true;
  console.error(
    'ops-facing exports present in index.ts but missing from ops-surface.ts:',
  );
  for (const name of opsMissing) console.error(`  - ${name}`);
}

for (const { facet, missing } of facetDrift) {
  failed = true;
  console.error(
    `ops facet ${facet} has exports missing from the public surface:`,
  );
  for (const entry of missing) console.error(`  - ${entry}`);
}

if (failed) process.exit(1);

console.log(
  `API barrel consistency passed (${rootKeys.size} root, ${engineOnlyKeys.size} engine, ${opsKeys.size} ops exports).`,
);
