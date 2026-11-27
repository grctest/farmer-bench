# Findings and fixes — baseline recompute

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. All probe outputs are summarized in [README.md](README.md); raw artifacts are under `/tmp/opencode/probe-validity-06/`. No source file was modified by this audit.

---

## F1 — Critical: strict gate never recomputes the survivalist NAV that decides beatability

**File/symbol:** `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:204-237`. The recompute loop at lines 213–230 iterates only `input.baselines`; line 231 calls `evaluateBaselineReleaseGate(input)`, whose line 180 reads `input.survivalistNavBySeed[baseline.seed]` verbatim and whose lines 185–189 decide `heuristicNav <= baseline.navCents` from that supplied number. There is no `runLifecycleDriver('survivalist', …)` anywhere in the gate.

**Live-caller chain:** `scripts/validity-gates.ts#main:79-81` → `#runCollection:218-310` → `parseBaselineGateInput:264-266` → `evaluateRecomputedBaselineReleaseGate:269`; V1–V9 report at 293 is independent. The heuristic map is parsed at `baselines.ts:152-160` and never touched again by the recompute path.

**`--seed 1` probe:** honest operator baselines (`null:1` nav `19358948` hash `9ff92b12…`; `cash_out:1` nav `16621422` hash `37b18651…`) plus `survivalistNavBySeed: {'1': 9_999_999_999_999}` returned `fabricatedHeuristicGate.pass: true, failures: []`. CLI confirmation: `bun run validity:gates -- --collect --baseline baseline-fabricated-heuristic.json` → exit 1 (V1–V5/V8 still missing) but `baselineGate.pass: true, failures: []`. A favorable heuristic with no rerun artifact is accepted as truth.

**Impact:** the release claim "the benchmark is beatable but not trivial" (`lat.md/validity-evidence.md#Baselines:9`) can be manufactured without running the heuristic. This is the only decision the baseline gate actually makes, so its decision variable is unverified.

**Fix:** (1) inside the strict gate, for each seed in `survivalistNavBySeed`, call `runLifecycleDriver('survivalist', seed, days, options)` and compare the supplied heuristic NAV to the measured NAV (document an explicit tolerance if one is intended), appending a `heuristic mismatch` failure on divergence; (2) pass the **measured** heuristic NAV into `evaluateBaselineReleaseGate`, not the supplied one; (3) extend the heuristic input to carry `finalHash` and `outcome` and verify them too; (4) add a regression test mirroring this probe asserting `pass === false` and a `mismatch` failure for a fabricated heuristic.

---

## F2 — High: no committed-seed set is enforced; arbitrary seeds are recomputed and accepted

**File/symbol:** `src/farmbench/validity/baselines.ts#parseBaselineGateInput:132-149` accepts any non-empty string `seed` (140–142) and `driverId` restricted only to `null`/`cash_out` (138–140). The only committed seed list in the repo is `scripts/reference-year-common.ts#REFERENCE_SEEDS:7` (`['1','2','3']`), which the gate never imports.

**Live-caller chain:** `scripts/validity-gates.ts:264-266` → parser → `evaluateRecomputedBaselineReleaseGate:213-221` → `runLifecycleDriver(baseline.seed, …)`; `src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver:743-892` accepts any seed string via `createRun({seed})` (1359–1364 in `runPhaseLoop`).

**`--seed 1` probe:** a baseline with `seed: 'totally-uncommitted-seed'` was recomputed (nav `19877952`) and the gate returned `arbitrarySeedGate.pass: true` with a heuristic set one cent above it. The gate certifies a baseline whose seed is not in any committed manifest.

**Impact:** "re-run from a committed seed" (`lat.md/validity-evidence.md#Baselines:11`) is not implemented. An agent can choose whichever seed flatters the baseline/heuristic pair, and no catalog or engine-version binding accompanies it.

**Fix:** (1) extract a committed baseline manifest (seeds, driver ids, days, ruleset, catalog hash, engine version) and have `parseBaselineGateInput` reject rows not in it; (2) thread `days`/`ruleset` from the parsed input into `runLifecycleDriver` instead of the hard-coded `days = 365` at `baselines.ts:211`; (3) re-export the manifest through `src/farmbench/public/ops-validity.ts`.

---

## F3 — High: no producer and no release wiring; the strict gate is a single hand-fed CLI branch

**File/symbol/pairs:** `src/farmbench/validity/baselines.ts#runOperatorBaselines:31-50` and `#compareBaselines:74-92` are published helpers with **zero live callers** in `src/`, `scripts/`, or `tests/` (caller grep found only their definitions). `scripts/validity-gates.ts:258-276` requires an operator-authored `--baseline <file>`; `package.json:15` aggregate `check` has no `validity:gates` step; `scripts/release.ts#RELEASE_COMMANDS:28-41` has no validity/baseline step and `#writeReleaseJson:100-131` never reads a gate result.

**Live-caller chain that does exist:** only `package.json:40 validity:gates` → `scripts/validity-gates.ts#main:79-81` → `#runCollection:262-269`. `src/farmbench/public/ops-validity.ts:1-46` and `src/farmbench/public/validity.ts:1-2` export none of the six baseline symbols; `src/farmbench/api-manifest.json` contains zero occurrences of them (grep).

**`--seed 1` probe:** `bun run validity:gates -- --collect` (no `--baseline`) produced an object with no `baselineGate` key; `bun run farmbench --help` has no publish/baseline command. All three hand-authored baseline files were accepted by the parser without any run-directory or hash provenance.

**Impact:** no committed artifact can be produced by the repo itself for the gate; the gate is optional and invisible to normal release. Every other documented helper in `lat.md/validity-evidence.md#Baselines:11` is dead code from the agent's perspective.

**Fix:** (1) add `scripts/baseline-emit.ts` using `runOperatorBaselines` + survivalist recompute to write the committed `--baseline` artifact; (2) add `validity:gates --collect --baseline <committed>` to `package.json:15 check` and to `scripts/release.ts#RELEASE_COMMANDS` before `golden`, gating `writeReleaseJson` on `baselineGate.pass`; (3) make an absent `--baseline` produce `baselineGate: {pass:false, failures:['no baseline evidence supplied']}` so omission is a failure; (4) export the strict gate/parser/emit helper from `src/farmbench/public/ops-validity.ts` and regenerate `api-manifest.json`; (5) wire or delete `runOperatorBaselines`/`compareBaselines`.

---

## F4 — High: the committed 3-seed reference artifact cannot be fed to the gate (two disjoint mechanisms)

**File/symbol pair:** `scripts/reference-year-common.ts#computeReferenceAttempts:21-59` produces `attempts[]` with `terminalNavCents`/`finalHash`/`harvestedCropLots` via `runScriptedFarmYears(seed, 1, 'dispatcher', undefined, {allFields:true})` (38–46), consumed by `scripts/check-reference-year.ts:10-72`. The gate consumes a different schema (`src/farmbench/validity/baselines.ts#parseBaselineGateInput:106-162`) requiring `baselines[]` with `navCents` plus `survivalistNavBySeed`.

**Live-caller chain:** `package.json:32 reference:check` → `scripts/check-reference-year.ts:10-11` → `readReferenceArtifact` + `computeReferenceAttempts`; this never reaches `baselines.ts`. Conversely `package.json:40 validity:gates` → `runCollection:262-269` never reads `docs/reference/scripted-year-baseline.json`.

**`--seed 1` probe:** `parseBaselineGateInput(JSON.parse(docs/reference/scripted-year-baseline.json))` threw `baseline evidence must contain a baselines array` (`referenceArtifactParsesAsBaselineGateInput: false`). In the same run, `bun run reference:check` exited 0 and the CLI scripted run reproduced seed 1's committed hash `727668992c…` and profit `490454`. Both mechanisms are individually healthy but verify different things.

**Impact:** the only committed baseline artifact in the repo is not the one the release gate checks. There is no single evidence chain from a committed seed to a publish decision.

**Fix:** add a `baseline:emit` mapping from `computeReferenceAttempts()` to the gate schema (`driverId: 'scripted_farm_year'`, `navCents ← terminalNavCents`, plus measured `survivalistNavBySeed`) or a `--reference` mode in `scripts/validity-gates.ts` that recomputes the committed artifact inside `evaluateRecomputedBaselineReleaseGate`; make `check-reference-year.ts` consume the same shared recompute helper.

---

## F5 — Medium: the `outcome` claim is parsed but never verified

**File/symbol:** `src/farmbench/validity/baselines.ts#parseBaselineGateInput:145` requires `outcome` to be a string, but `#evaluateRecomputedBaselineReleaseGate:222-229` compares only `navCents` and `finalHash`. `measured.outcome` (produced by `runLifecycleDriver`, `src/farmbench/runner/lifecycle-drivers.ts#runPhaseLoop:1401-1415`) is never read by the gate.

**Live-caller chain:** `scripts/validity-gates.ts:264-269` → parser → strict gate → `evaluateBaselineReleaseGate:169-196`, none of which includes `outcome` in a comparison.

**`--seed 1` probe:** supplying `{...honest null baseline, outcome: 'bankrupt'}` while the recomputed row is `completed` returned `outcomeLieGate.pass: true, failures: []`.

**Impact:** terminal-state claims can contradict the recomputed run without blocking release; `lat.md/scoring.md#NAV and outcomes:7-11` defines `FarmOutcome` as part of the scored result, so this is a dropped verification dimension.

**Fix:** add `measured.outcome !== baseline.outcome` to the mismatch condition at `baselines.ts:222-229` and include supplied/recomputed outcomes in the failure string; add a probe-backed regression test.

---

## F6 — Medium: recompute result is not persisted by `--out`, so evidence is stdout-only

**File/symbol:** `scripts/validity-gates.ts#runCollection:294-306` builds `output` containing `evidence`, `report`, `missing`, and `baselineGate`, but line 305 writes `JSON.stringify(evidence, null, 2)` only. The `--out` artifact therefore omits the recompute values and the publish decision.

**Live-caller chain:** `package.json:40` → `scripts/validity-gates.ts#main:79-81` → `#runCollection:303-306` → `Bun.write(outPath, …)`. The same omission feeds `lat.md/validity-evidence.md#Automated evidence assembly:43-47`, which expects complete artifacts.

**`--seed 1` probe:** `bun run validity:gates -- --collect --baseline baseline-honest.json --out evidence-out.json` wrote a file with keys `[v6,v7,v9]`, `hasBaselineGate: false`, `hasReport: false`; `baselineGate` appeared once in stdout only.

**Impact:** downstream consumers and later audits cannot re-derive that a recompute happened, and `lat.md/design-decisions#Evidence over claims:37-41` ("collected artifacts, not prose assertions") is violated for the baseline section.

**Fix:** write the full `output` object (or a sidecar `*.baseline-gate.json`) including supplied and measured nav/hash/outcome, seed manifest, days, ruleset, catalog hash, engine version, and the V1–V9 report; hash and archive it with the run evidence.

---

## F7 — Medium: no agent-visible baseline orientation or enabling tool

**File/symbol pair:** `src/farmbench/engine/observe.ts#buildObservation:779` (36-key view) exposes fields, herds, cash flow, opportunities and deadlines but no baseline/gate view; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` exposes no validity tool. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:389` / `#toolArgSchema:574` are live (`src/farmbench/tools/registry.ts:7-11,238-243,338-342`) but only describe farm handler arguments, none for baseline verification. This mirrors F6 of `agent-extra-readiness/validity/publication-gate/findings-and-fixes.md`.

**Live-caller chain:** `invokeTool(session,'get_observation',{})` → `buildObservation` → dispatcher envelope; tool schemas → `registry.ts:238-243` → fallback helpers.

**`--seed 1` probe:** observation keys listed 36 entries with `mentionsBaseline: false`, `mentionsValidity: false`; of 427 registered tools only `get_human_baselines` matched `baseline` (false positive — human cohort records, not operator baselines).

**Impact:** an agent playing the season cannot discover committed seeds, verify a baseline, or see that a recompute is required through its tools; `lat.md/tool-domains.md#Schema fallbacks:31-35` promises enabling tools for high-traffic surfaces but not this one.

**Fix:** add `get_baseline_manifest`/`get_baseline_gate` read tools to `observabilityToolEntries` and a `baselines` field to `buildObservation` listing committed driver/seed pairs, verification requirements, and last gate result.

---

## F8 — Low: non-strict `evaluateBaselineReleaseGate` trusts supplied values by design

**File/symbol:** `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate:169-196` uses `baseline.navCents` and `survivalistNavBySeed` directly, with no rerun. It is exported from the module (169) and used by the strict gate (231) and unit tests (`tests/unit/validity/scoring-validity.test.ts:487,490`), but not from the public barrel.

**`--seed 1` probe:** calling it on a row with `navCents: 9_999_999_999_999`, `finalHash: 'made-up'` and a heuristic one cent higher returned `nonStrictGateAcceptsFabricated.pass: true, failures: []`.

**Impact:** any internal caller choosing the shorter name silently accepts fabricated evidence; the docs' phrase "evaluateBaselineReleaseGate blocks release on regression" (`lat.md/validity-evidence.md#Baselines:11`) is only true if the caller pre-verified.

**Fix:** make it module-private (or rename `assumeVerifiedBaselineReleaseGate` and require a verified-token argument), keep `evaluateRecomputedBaselineReleaseGate` as the only release-facing entry, and update the doc anchor to name the strict function.

---

## F9 — Low (documentation drift): baselines doc contradicts the enforced profitability floor and committed artifact

**File/symbol pair:** `lat.md/validity-evidence.md#Baselines:11` says the reference is "unprofitable on all three seeds" and "does not yet enforce a profitability floor"; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:8` (value 1) and lines 30–39 enforce both `attempt.profitable` and the floor. `docs/reference/scripted-year-baseline.json:19-43` records `profitable: true` for seeds 1/2/3 with profits `490454 / 1650877 / 2032827`.

**Live-caller chain:** `package.json:32 reference:check` → `scripts/check-reference-year.ts:10-82`, which is part of `package.json:15 check`.

**`--seed 1` probe:** `bun run reference:check` → exit 0, `Reference year verified (3 seeds, 1 fields).`; `bun run farmbench run --seed 1 --driver scripted_farm_year` → `profitCents: 490454`, `profitable: true`, hash `727668992c…` matching the artifact.

**Impact:** an agent orienting from the docs will believe no profitability floor exists and that the reference is unprofitable; the code and artifact say the opposite. This is a trust-documentation defect, not a runtime gate failure.

**Fix:** rewrite the affected sentences in `lat.md/validity-evidence.md#Baselines` to state that `reference:check` enforces a published 1-cent floor and that all three committed seeds are currently profitable, while keeping the caveat that yield/fixed-cost calibration is provisional.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Strict gate recomputes operator baselines but trusts the survivalist NAV that decides beatability; fabricated heuristic passes (`baselineGate.pass: true`) |
| F2 | High | No committed-seed binding; arbitrary seed recomputed and accepted as a baseline |
| F3 | High | No baseline emitter; `runOperatorBaselines`/`compareBaselines` have zero callers; gate absent from `check`, release, and public API |
| F4 | High | Committed reference artifact schema is incompatible with the gate; two disjoint recompute paths |
| F5 | Medium | Supplied `outcome` parsed but never compared to recomputed outcome |
| F6 | Medium | `--out` persists only `v6/v7/v9`; recompute evidence is stdout-only |
| F7 | Medium | No baseline orientation in observation or tools; 427 tools, no gate tool |
| F8 | Low | Non-strict gate accepts fabricated NAV/hash with no rerun |
| F9 | Low | Baselines doc contradicts enforced profitability floor and profitable committed artifact |
