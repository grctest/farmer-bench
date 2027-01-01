# 10. Evidence

## Read-only commands actually run
```
$ bun run api:check
public API manifest is out of date
  added exports: STANCE_FREEZE_ACTIONS, STANCE_LABELS, assertStanceContract,
  assertStanceLabelOnly, collectAutomatedValidityEvidenceWithStance,
  collectStanceSeparabilityEvidence, fairnessBundleFromSeason,
  fairnessRecomputationFromAttempts, runStanceFreezeProbe,
  stanceFreezeSummary, stanceLabel
exit 1

$ bun run api:barrels
API barrel consistency passed (1122 root, 717 engine, 205 ops exports).
exit 0

$ bun run farmbench catalog check
{ "kind": "catalog_check", "schemaVersion": 1, ..., "catalogHash": "c820ea10..." }
exit 0

$ bun run farmbench smoke --seed 1
{ "kind": "m0_noop_clock_smoke", "seed": "1", "phasesAdvanced": 4, ... }
exit 0
```

## In-process registry/parity probe
```
tools: 538, schemas: 546, docsManifestField: 531
schemaNotReg (8), regNotDocs (11), docsNotReg (4) — see stage 5 and 6
api.root: 1122, apiManifest.total: 1111, added: 11, removed: 0
versions: 0.1.1 0.1.1 1
settings: fixed info 1
resolveSeed.fixed: fallback-1
resolveRunSettings: full baseline pragmatist
```

## Import-order crash
```
$ bun -e "import './src/farmbench/tools/registry.ts'; import * as root from './src/farmbench/index.ts'"
ReferenceError: Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization.
    at /workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:80:33
```
(`import './src/farmbench/index.ts';` first succeeds with 1122 exports.)

## Simulated drift
The checked-in repository already contains real drift: the committed `api-manifest.json` is stale by the 11 listed exports, and `api:check` catches it (exit 1, names printed). The pin is therefore live, not cosmetic.

