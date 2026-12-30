# Findings and fixes — no-op / subsistence control farmer

Ranked by severity. Evidence is from the current tree on 2026-12-28 plus the fixed-seed probes recorded in [verification.md](verification.md).

## F-01 (High) — Committed seed-1 no-op and reference baselines are stale

**Evidence**

- `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` (line 110) expects `null` seed 1: `navCents: 12_083_605`, `finalHash: 26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, `outcome: completed`.
- `docs/reference/scripted-year-baseline.json` expects `openingNavCents: 35_110_638`, `terminalNavCents: 12_064_668`, `outcome: completed`.
- Current `createRun({seed:'1'})` opens at **22,137,700** (22,178,500 via `scoreFarmRun`), and the 365-day public-tool no-op probe reaches bankruptcy at day 327 on `persistent_negative_cash` with forced NAV 4,249,496.
- The 1 m and 10 m no-op prefixes are identical for 10 days (cash 9,844,622, debt 0, operating line 5,000,000, 82 postings), so the divergence is not a probe grid artefact.
- `ux_playwright/specs/testing_prompts/10-noop-subsistence-control-farmer.e2e.ts` repeats the stale 35,110,638 / 12,083,605 figures in its header comment.

**Impact**: the committed score floor is not comparable with the current engine; `evaluateRecomputedBaselineReleaseGate` will report a mismatch and any leaderboard or control comparison against these fixtures is invalid.

**Fix**: decide which state is intended. If the new bankruptcy path is intended, regenerate `docs/reference/scripted-year-baseline.json` (`bun run reference:year`) and update `COMMITTED_BASELINE_GATE_INPUT`, then update the e2e comment. If the no-op is meant to complete, fix the financial cause (see below) rather than only editing the fixture. Root-cause candidates: the operating line freezes on day 275 when the no-op files no lender package (`src/farmbench/engine/lender.ts#rolloverOperatingLine`), after which accumulating compliance fines (`src/farmbench/engine/compliance.ts`, fines account reached 8,160,213 cents in the probe) make cash negative.

## F-02 (Medium) — The no-op control is not persisted or archived

**Evidence**: `src/farmbench/cli/commands/run.ts#runRunCommand` calls `persistScoredRun` only when `driver === 'scripted_farm_year'` (lines 341–367); the no-op branch calls `runDispatcherNoopYears` with no `SessionPersistence`. `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` creates its session without persistence (line 35 onward). A no-op CLI run therefore never creates a run store, snapshot sequence or archive.

**Impact**: the prompt's "snapshots, run store and archive close cleanly" cannot be observed from the actual control command; a no-op regression has no durable sealed artifact.

**Fix**: give `runDispatcherNoopYears` an optional persistence/runtime object (or have the CLI wrap no-op results in `persistScoredRun` after adding `finalState` to the result), writing per-phase snapshots, a manifest, and a `writeRunArchiveManifest`; the no-op store path already works when wired (see [06-persistence.md](06-persistence.md)).

## F-03 (Medium) — Deferred-upkeep asset haircut is observation-only

**Evidence**: `lat.md/machinery-labor.md#Inputs and upkeep` says `assetDebtHaircutPct` haircuts asset value by up to 30%. `assetDebtHaircutPct` is defined at `src/farmbench/engine/upkeep.ts` line 261 but referenced only by `src/farmbench/engine/observe.ts` (line 340) and public re-exports. `src/farmbench/engine/scoring.ts#collectRawSums` (line 847) does not read the upkeep ledger. In the deferred-upkeep probe `assetHaircutPct` was 0.005 in observation while NAV buckets did not move.

**Impact**: the documented consequence of neglecting assets never reaches the score; an agent can defer upkeep for a visible warning that has no valuation cost.

**Fix**: apply a single-authority haircut in `src/farmbench/engine/scoring.ts#collectRawSums` (or in the asset-value writer) using `assetDebtHaircutPct(totalUpkeepDebtPoints)` on the relevant machinery/structures buckets, and add a regression that a deferred item lowers NAV by the published fraction. If the haircut is intentionally advisory, change the documentation instead.

## F-04 (Low) — `v6.upkeep` misreads deferred items

**Evidence**: `src/farmbench/engine/observe.ts` declares `V6UpkeepRow` with a synthetic `deferred?: boolean` (line 226) but `UpkeepItem` uses `status: 'due' | 'deferred' | 'done'` and `materialsCostCents`. `src/farmbench/engine/observe.ts` lines 320–322 compute `dueCount: item.deferred !== true`, `deferredCount: item.deferred === true`, and `debtProxyCents` from non-existent `dueCents`/`costCents`. In the probe with one deferred item: `dueCount: 1`, `deferredCount: 0`, `debtProxyCents: 0`.

**Impact**: the idle-agent administration view reports the opposite of the real deferred state and zero proxy cost.

**Fix**: type the row as `UpkeepItem` (or project it from the real type), compute `deferredCount` with `item.status === 'deferred'`, `dueCount` with `item.status === 'due'`, and sum `materialsCostCents` for `debtProxyCents`.

## F-05 (Low) — No-op result envelope hides terminal metadata

**Evidence**: `src/farmbench/runner/dispatcher-scripted.ts#DispatcherScriptedResult` (lines 21–30 / return at line 99) contains only `seed`, `steps`, `finalHash`, `navCents` and optional observability/perturbation labels. The full probe terminated at tick 1,304 with `persistent_negative_cash`, but the call result cannot state why or provide an `outcome`/`navBasis`.

**Impact**: a caller of the default no-op driver cannot tell completed from bankrupt without reading state separately; the prompt explicitly asks about `bankruptcyReason` consistency across dispatcher/snapshot/scoring.

**Fix**: add `bankruptcyReason: bankruptcyReason(session.run.state)`, `outcome` from `scoreFarmRun`, `navBasis`, and `requestedSteps` to `DispatcherScriptedResult` and the CLI output.

## F-06 (Low) — The reference no-op never calls `reflect` or sleep

**Evidence**: `runDispatcherNoopYears` only invokes `end_phase`/`end_day` (loop at `src/farmbench/runner/dispatcher-scripted.ts` lines 80–96). It never invokes `reflect` and never supplies `wake_in_days`.

**Impact**: the reference baseline does not cover the two remaining allowed control tools; `reflect` is reachable but untested in the baseline, and a sleep regression would not show up there.

**Fix**: add a representative `reflect` call while in a reflection window and a bounded multi-day `wake_in_days` case to the control driver or a dedicated control probe. The manual probe exercised `reflect` 325 times without state divergence.

## F-07 (Low) — The no-op band is not a strict score floor

**Evidence**: `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (lines 297–308) sets `noop_loop` and `null` to a 0.5–1.5 terminal-NAV ratio; `driverWithinBand` (line 437) accepts anything in that range. The current forced ratio is 4,249,496 / 22,178,500 ≈ 0.192, below the band minimum, while a no-op at 1.2× would pass.

**Impact**: the band neither guarantees a no-op floor nor catches a huge no-op loss; it should not be read as a monotonic control assertion.

**Fix**: set the no-op upper bound to ≤ 1.0 (or require terminal ≤ opening for the no-action control), and record a separate expected-bankruptcy check if the day-327 terminal path is intended. Re-evaluate the lower bound against the new baseline rather than leaving the provisional 0.5.

## F-08 (Info) — Default no-op does not exercise insurance, payroll, tax or interest

**Evidence**: the opening farm has no insurance policy, no hired hands, no filed return and no term-loan debt. In the 16-tick night probe, only upkeep reserve, lease rent, coop bedding, manure handling and mortality posted; `duplicateOnceKeys` was empty. Those passes are wired in `createFinanceSystem` but absent at runtime.

**Fix**: no code change required for the current prompt, but pair the control with a small seeded fixture that owns one policy, one hand, and one term loan if the release gate needs coverage of every Night pass.

## F-09 (Info) — The golden no-op canary covers only 24 ticks

**Evidence**: `tests/golden/canary-hashes.ts` (`NOOP_GOLDEN_TICKS = 24`) and `tests/golden/noop-run.test.ts`. A full-year no-op drift after tick 24 is not caught by this canary.

**Fix**: keep the 24-tick canary as a smoke test; rely on the committed reference-year check (once refreshed) for long-horizon coverage.

