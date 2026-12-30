/**
 * Fixed-seed (seed 1) probe for the V9 tool-boundary-security farmer audit.
 *
 * Stage 2: enumerate the real declared and exposed tool surfaces that V9
 * compares, and show whether they are independent lists or one derivation.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-02-declared-surface.seed1.ts
 */
import {
  exportToolSchemas,
  listTools,
  providerVisibleTools,
} from '../../../../../src/farmbench/tools/registry.ts';
import { measureLiveToolBoundary } from '../../../../../src/farmbench/validity/capabilities.ts';

const declared = providerVisibleTools().map((tool) => tool.name);
const exposed = exportToolSchemas().map((schema) => schema.name);
const registered = listTools().map((tool) => tool.name);

const declaredSet = new Set(declared);
const exposedSet = new Set(exposed);
const registeredSet = new Set(registered);

const boundary = measureLiveToolBoundary();

const out = {
  counts: {
    registered: registered.length,
    providerVisible: declared.length,
    exportedSchemas: exposed.length,
  },
  hiddenFromProvider: registered.filter((name) => !declaredSet.has(name)),
  aliasEntries:
    providerVisibleTools().length -
    providerVisibleTools().filter((tool) => registeredSet.has(tool.name))
      .length,
  declaredNotExposed: declared.filter((name) => !exposedSet.has(name)),
  exposedNotDeclared: exposed.filter((name) => !declaredSet.has(name)),
  boundary: {
    declaredToolsOnly: boundary.declaredToolsOnly,
    undeclared: boundary.undeclared,
    missing: boundary.missing,
    declaredTools: boundary.declaredTools.length,
    exposedTools: boundary.exposedTools.length,
  },
  liveSourcesIndependent: false,
  derivedFromSameCall:
    'exportToolSchemas() maps providerVisibleTools(), so declared===exposed by construction',
  sampleDeclared: declared.slice(0, 5).sort(),
  sampleExposed: exposed.slice(0, 5).sort(),
};

console.log(JSON.stringify(out, null, 2));
