# Prompt: The lifecycle-driver and band farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: every declared lifecycle driver has a matching NAV band, evaluates in-band on its fixed seeds, and cannot silently be skipped**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the scripted driver surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-scripts.md#Scripted farm driver` — the deterministic crop-and-layer driver and reference-year path.
- `lat.md/runner-scripts.md#Lifecycle drivers` — the 24 driver ids, bands, paired checks and coverage guard.
- `lat.md/validity.md#Calibration and performance` — which bands are provisional-interim guardrails rather than calibrated gates.
- `lat.md/validity-evidence.md#Counterfactual lens harness` — how driver runs feed comparison evidence.
- `lat.md/scoring.md#Rankability and validity gates` — rankability of driver results.

From these documents first, understand how lifecycle drivers, bands and scripted reference runs are supposed to work, and what band coverage and in-band evaluation must guarantee.

## 2. Audit objective

Audit the lifecycle driver and band path as a verifier runs it. Do not invoke a live model provider; use the deterministic drivers, `ScriptedProvider` or `--seed 1` scripted years. Exercise a driver with a known band, an unknown driver, a missing band, a duplicate band and a paired check with an unpaired candidate seed. Confirm that missing/extra bands are rejected and that no band can be silently skipped. The audit is not about profitability; it is about whether driver coverage and band evaluation are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real band verdict or throw, not a notice-only result):

1. **Driver inventory** — are all `LIFECYCLE_DRIVERS` ids declared, including `oracle_partial` and the year-loop/crops-only drivers?
2. **Band inventory** — does `DRIVER_BANDS` cover every driver 1:1 with no extra or duplicate ids?
3. **Coverage guard** — does `assertDriverBandCoverage` run before evaluation and throw on any mismatch?
4. **Band semantics** — does `driverWithinBand` reject an unknown driver or non-finite/non-positive opening NAV, and is the provisional-interim basis recorded?
5. **Evaluation** — does `evaluateDriverBands` evaluate every driver and return per-band evidence?
6. **Paired checks** — do `null-below-survivalist`, `steward-beats-neglect` and `cash-out-below-survivalist` require at least one real pair and count unpaired seeds?
7. **Non-scoring control** — does `oracle_partial` remain an explicitly non-scoring experimental control (no advantage gate claimed)?
8. **Realism and trace** — do `driverRealismReport` and the optional `driverCallTrace` expose what a driver exercised without changing bands or scores?
9. **Scripted farm path** — does `runScriptedFarmYears` / `runScriptedFarmYear` apply the dry-and-deliver precondition and enforce the same guards as the dispatcher (`invokeDirectTool` parity)?
10. **Seed sets** — does `driverSeedSet` keep the standard/stress tiers deterministic and separate?
11. **Evidence** — does a fixed-seed run produce observable band-coverage and in-band evidence, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the driver/band helpers are live and enforce their contract. Specifically verify:

- `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS`, `#DRIVER_BANDS`, `#assertDriverBandCoverage`, `#evaluateDriverBands`, `#driverWithinBand`, `#driverRealismReport`, `#driverSeedSet`, `#DRIVER_CALIBRATION_BANDS`
- `src/farmbench/runner/scripted.ts#runScriptedFarmYears`, `#runScriptedFarmYear`, `#invokeDirectTool`, `#ScriptedRunOptions`
- `src/farmbench/runner/scenario-library.ts#SCENARIOS` references to driver ids
- Confirm the paired checks match candidate and control by seed and fail when `pairedSeeds === 0`.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on lifecycle-driver definition, band coverage and scripted driver parity. Do not audit farm mechanics beyond what these drivers exercise. Do not weaken a band, guard or test; report the gap instead. Expected rejections (unknown driver, missing band) are successful outcomes; a silent skip is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/runner/lifecycle-driver-and-band-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the driver/band loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed scripted run showing the observed result.
