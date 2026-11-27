# Findings and fixes — baseline recompute

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (artifacts in `/tmp/opencode/fb023/`). No source file was modified.

---

## F1 — Critical: committed baseline sentinel has drifted; every committed rerun fails [R]

**File/symbol [S]:** `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT:110-133` pins null:1 `19_358_948`/`f7cc8a0e…`, cash_out:1 `15_653_920`/`ea7b2eb6…`, heuristic `21_840_453`. `evaluateRecomputedBaselineReleaseGate:260-272` re-runs each row; `#recomputeHeuristicNavs:307-310` re-runs the survivalist driver.

**Live-caller chain [S]:** `scripts/release.ts#RELEASE_COMMANDS:37-48` → `scripts/validity-gates.ts#main:79-83` → `#runSelfCheck:222-224` / `#runCollection:339-346` → `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)`.

**Probe [R]:** `runLifecycleDriver('null','1',365)` → nav `12_083_605`, hash `26d5020f…`; cash_out:1 → `17_243_161`/`ccf2fa4d…`; survivalist → `15_075_711`. `bun run validity:gates -- --self-check --baseline committed` → exit 1, `baselineGate.pass:false`, five failures (two `evidence mismatch`, one `heuristic mismatch`, two `missing heuristic`).

**Impact:** the release gate cannot pass with the repo's own committed data; the "drift sentinel" is itself stale.

**Fix:** add `scripts/baseline-emit.ts` that recomputes all rows from the shipped engine with a `--seed 1` rerun and writes a reviewed artifact; point `--baseline committed` at it; make `check` fail when the committed artifact's recompute result drifts.

---

## F2 — Critical: `--self-check` can never publish; release workflow always blocks [R]

**File/symbol [S]:** `scripts/validity-gates.ts#runSelfCheck:209-213` calls `collectAutomatedValidityEvidence()` with no base, so V1–V5/V8 are absent; `#runSelfCheck:238-242` requires `release.publishable`. `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:114-142` auto-fills only V6/V7/V9; externally derived sections stay opt-in.

**Live-caller chain [S]:** `scripts/release.ts#RELEASE_COMMANDS:37-48` → `runReleaseWorkflow:79-87` → `validity:gates -- --self-check --baseline committed` → `runSelfCheck` → `validityReleaseReport:213` → exit 1 via `main:83`.

**Probe [R]:** `bun run validity:gates -- --self-check` → exit 1, `harnessPass:true`, `verifiersSatisfied:true`, `release.publishable:false`, `missing V1,V2,V3,V4,V5,V8`, `baselineGate` absent. `bun run validity:gates -- --collect --baseline committed` → exit 1 with the same missing set.

**Impact:** `runReleaseWorkflow` always stops at `validity-gates`; `dist/release.json` records a nonzero step, so no publication seam demonstrably completes.

**Fix:** supply the externally derived evidence in `runSelfCheck` (or switch the release step to `--collect` with archive/calibration evidence) and decouple the harness boolean from full publication readiness.

---

## F3 — High: baseline producers and public API are missing [S]

**File/symbol [S]:** `src/farmbench/validity/baselines.ts#runOperatorBaselines:31-50` and `#compareBaselines:74-92` have **zero live callers** in `src/`, `scripts/`, `tests/` (caller grep: definitions only). `src/farmbench/public/ops-validity.ts:1-46` exports evidence/exploit/gate helpers but no baseline symbol. `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` contain no baseline/validity fields (grep: zero hits); the only matching registered tool is `get_human_baselines` (`advanced-systems.ts:1827`), which is human cohort data.

**Probe [R]:** direct call to `runLifecycleDriver` succeeded, but no repo command emits a baseline artifact; `--baseline <file>` must be hand-authored.

**Impact:** an agent cannot discover, produce or verify a baseline through its tool surface; the documented helpers are dead code from its perspective.

**Fix:** wire `runOperatorBaselines` into a `baseline:emit` CLI, export the strict gate/parser/sentinel from `ops-validity.ts`, add `get_baseline_manifest` and a `baselines` field to `buildObservation`.

---

## F4 — Medium: non-strict gate trusts supplied values by design [S/R]

**File/symbol [S]:** `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate:210-237` reads `baseline.navCents` (`:226`) and `survivalistNavBySeed` (`:221`) directly. Live callers: strict gate `:276-279` and tests only.

**Probe [R]:** direct call with `navCents: 9_999_999_999_999`, `finalHash:'made-up'`, heuristic one cent above → `pass:true, failures:[]`.

**Fix:** rename to `assumeVerifiedBaselineReleaseGate`, keep it module-private, and require a verified-token argument.

---

## F5 — Medium: outcome claim is parsed but never verified [S]

**File/symbol [S]:** `parseBaselineGateInput:176,186` requires `outcome: string`; `evaluateRecomputedBaselineReleaseGate:265-272` compares only NAV/hash; `measured.outcome` is discarded. `lat.md/scoring.md#NAV and outcomes:9-13` treats `FarmOutcome` as part of the scored result.

**Fix:** add `measured.outcome !== baseline.outcome` to the mismatch condition and split the combined failure into three dimension-specific failures.

---

## F6 — Low: no committed-seed/engine-version binding [S]

**File/symbol [S]:** `parseBaselineGateInput:173-190` accepts any non-empty `seed`; there is no check against a committed manifest, and `days = options.days ?? 365` (`:252`) is a hidden default. Only `scripts/reference-year-common.ts#REFERENCE_SEEDS` exists and the gate never imports it.

**Fix:** introduce a committed baseline manifest (seed, driver, days, ruleset, catalog hash, engine version) and validate against it in the parser.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Committed sentinel stale; `--baseline committed` fails every row [R] |
| F2 | Critical | `--self-check` always exits 1 (V1–V5/V8 missing); release always blocks [R] |
| F3 | High | `runOperatorBaselines`/`compareBaselines` dead; no emitter, no public API, no agent visibility [S] |
| F4 | Medium | Non-strict gate accepts fabricated NAV/hash [S/R] |
| F5 | Medium | Supplied `outcome` never compared to recomputed outcome [S] |
| F6 | Low | No committed-seed or engine-version binding in parser [S] |
