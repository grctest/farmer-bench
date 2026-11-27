# Stage 3 — Automated collection

## Contract and intended split

`src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (evidence.ts:109-137) is documented as the M13-09 collector: deterministic **V6/V7/V9** are generated from live harnesses; externally-derived **V1–V5/V8** remain opt-in and "missing sections still fail closed." It destructures `collectDeterministicChecks = true`, `secrets`, `publicPayloads`, and `...base`. If `collectDeterministicChecks` is false it returns `buildValidityEvidence(base)` immediately (evidence.ts:118), skipping **V6, V7 and V9**. Otherwise it generates:
- V6 from `base.exploits ?? collectExploitSuiteEvidence()` (evidence.ts:126),
- V7 from `base.dominance ?? collectDominanceEvidence()` (evidence.ts:127),
- V9 from `base.security ?? capabilityEnforcementReport({...})` (evidence.ts:128-135).

`src/farmbench/validity/evidence.ts#collectArchiveEvidence` (evidence.ts:148-189) produces V3 rows from verified archive manifests; `parseCalibrationEvidence` (evidence.ts:192-225) produces V8 metrics. Both are opt-in in `scripts/validity-gates.ts#runCollection` (validity-gates.ts:237-257).

`scripts/validity-gates.ts#runCollection` (validity-gates.ts:218-310) computes V6 as static `collectExploitSuiteEvidence()` + `collectEngineExploitEvidence()` (lines 277-286), then calls `collectAutomatedValidityEvidence({ ...base, ...archives, ...calibration, exploits })` (lines 287-292). Because `...base` is spread wholesale, an operator-supplied base can also set `collectDeterministicChecks`.

## Live-caller chain

`collectAutomatedValidityEvidence` — defined evidence.ts:109 → called by `scripts/validity-gates.ts#runSelfCheck` (validity-gates.ts:174) and `#runCollection` (validity-gates.ts:287) → `main` dispatch at validity-gates.ts:76-81. Re-exported through `src/farmbench/public/ops-validity.ts:11`. `collectArchiveEvidence` and `parseCalibrationEvidence` are called only by `runCollection` (validity-gates.ts:255, 241).

## Probe results (script probes)

All commands run as `bun scripts/validity-gates.ts --collect --base <file> --pretty` in the byte-identical mirror.

| Probe | Base file | Result |
|---|---|---|
| P0 | no base | `missing=[V1,V2,V3,V4,V5,V8]`, publishable=false, exit 1; V6 27/27, V7 23 strategies/4 seeds, V9 clean |
| P1 | `base-partial.json` (`note` only) | same as P0 — partial base still fails closed, exit 1 |
| P2 | `base-mask.json` supplying `dominance.obviousRiskFreeDominant=true` and `security.declaredToolsOnly=false, forbiddenCapabilities=['supplied'], exposedSecrets=['supplied']` | `missing=[V1,V2,V3,V4,V5,V7,V8,V9]`; V7 evidence `strategies=4; seeds=4; obviousRiskFreeDominant=true`, V9 `declaredToolsOnly=false; forbidden=supplied; secrets=supplied`, exit 1. **The supplied values replaced the live collectors** (P0 had V7/V9 passing) |
| P3 | `base-full-nolivechecks.json` with `collectDeterministicChecks:false` and all nine sections supplied as plain JSON | `missing=[]`, **publishable=true, exit 0**; V7 `strategies=4; seeds=4; obviousRiskFreeDominant=false` (from base, not the live 23-strategy sweep), V9 from base; V6 still `27/27` because `runCollection` injects its own computed `exploits` after the base spread |

## What works

- The default path generates V6/V7/V9 from live harnesses and leaves V1–V5/V8 absent (P0/P1).
- The skip path does fail closed *if the base is partial* — omitted V6/V7/V9 become missing gates.

## What is broken for an agent

- **`--base` masks two of the three "automated" gates.** `base.dominance ?? collectDominanceEvidence()` and `base.security ?? capabilityEnforcementReport(...)` prefer operator-supplied data over the live probe. P2 proves the live results are discarded.
- **`--base` can disable deterministic checks.** P3 passes with `collectDeterministicChecks:false`; only V6 survives because `runCollection` hard-injects exploits. There is no marker in the output distinguishing live-collected from asserted sections, so a downstream reader cannot tell that V7/V9 were never probed.
- `--archive`/`--calibration-evidence` override `base.archives`/`base.calibration` when given, but with neither flag a base-supplied V3/V8 passes unchecked — consistent with the docs (V1–V5/V8 are opt-in) but still unlabeled.

## Fix

See **F2** in [findings-and-fixes.md](findings-and-fixes.md).
