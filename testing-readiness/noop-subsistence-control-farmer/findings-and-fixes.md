# Findings and fixes — no-op / subsistence control farmer

Severity-ranked from current source tracing plus real seed-1, provider-free probes. **Critical** = breaks committed baselines/comparability; **High** = a documented control assertion is false or unenforced; **Medium** = survivable drift or an unexercised subsystem; **Low** = documentation/usage nuance. All fixes are prose only — nothing was edited.

## Summary of what held

- **Phase clock is exact.** 1460 ticks in the CLI, the pure `end_phase` parity loop and the manual `reflect`/sleep loop; all three produced final hash `cd1df70b08ab4201bdfd46f8a1ec880ac3bd6218c09d9837c3de245a555def44`. Sleep (`wake_in_days: 7`) simulated 7 days phase-by-phase, skipped 7 reflections and woke `completed` (`clock.ts#clockToolEntries` :11, `phase-advance.ts#advanceSleepDays` :275, `dispatcher.ts:1208`).
- **Canonical system order/set is enforced** by `tick.ts#CANONICAL_SYSTEM_ORDER` (:18), `#runTick` (:71), `#assertSameSystemSet` (:104) and `#validateSystemOrder` (:121); no divergence in 1460 ticks.
- **Fixed Night composer runs nightly** in documented hash order (`finance-system.ts#createFinanceSystem` :72, passes :95-120); household draw and upkeep reserve each posted 365/365 times; 365 owner-only `WELLBEING_STATUS` notices confirm the night-domain fix.
- **Bankruptcy predicate is genuinely shared** across `scoring.ts#bankruptcyReason` (:824), `facade.ts#navSnapshot` (:298), `dispatcher.ts:994`, `invoke-guards.ts#isTerminatedCallBlocked` (:27) and `scoreFarmRun` (:428). The no-op run returns `null`, cash 4,593,345¢, debt 0.
- **Dual-basis scoring is consistent and reproducible**: holding 21,167,345¢ / forced 15,208,245¢ at terminal; `profitCents: -5,418,655`, `profitable: false`, `outcome: 'completed'` in every probe. The floor is honestly negative.
- **Idle agent is not blind**: `observe.ts#buildObservation` (:493) returned a `crewHint`, four labelled opportunities, 389 notices and a 14-day payable view (450,000¢, not critical).
- **Persistence closes cleanly** when driven explicitly: 9 snapshots + 8 day logs written, read-only reopen, archive `verifies: true`.
- **The current scripted driver does land its grain**: `scripted.ts:571` `dry_batch` + `:590-594` `sell_spot({scheduleHaul: true})`; fresh probe `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439,926`.

---

## F-01 — Critical — Committed baseline and golden fixtures no longer reproduce; comparability broken

- **Where:** `docs/reference/scripted-year-baseline.json`, `scripts/check-reference-year.ts:28-59`, `tests/golden/noop-run.test.ts:53`, `src/farmbench/engine/facade.ts#stateHash` (:324).
- **Evidence:** `bun run reference:check` failed on all three seeds (`finalHash` drift; opening NAV recorded 27,486,000 vs measured 26,586,000¢; terminal/profit drift on every seed). `bun run golden` failed on the catalog hash (`8f13b800…` expected vs `5fac0be5…` received) and the 1,460-phase replay hash. The no-op CLI final hash/NAV (`cd1df70b0…`, 21,167,345¢) also differs from v2's recorded `noop_loop` NAV 22,067,345¢ by exactly the 900,000¢ opening-NAV delta.
- **Fix (prose):** treat the −900,000¢ opening-NAV change as a reviewed physics/config change: identify the catalog/scenario edit that changed opening NAV, then regenerate with `bun run reference:year` and `bun run golden:update` in one commit, including the `Golden-Update: true` trailer and an Unreleased `CHANGELOG.md` comparability note per root `README.md:50`. Recompute every agent-readiness-v2 scenario that quotes the old baseline before reusing its "worse than no-op" margins. Do not hand-edit the fixture to match. Because the tree was being edited concurrently during this audit, first re-run both gates against the settled tree; this finding records the measured drift, not an assertion that the drift is final.
- **agent-readiness-v2 relevance:** `README.md:17-21`, `crops-only-farmer/stage-7-profit.md:18-26`, `solo-diy-farmer/stage-7-profit.md:12-34`, `value-added-direct-marketing-farmer/stage-7-profit.md:23`, `pure-tenant-farmer/stage-7-profit.md:20`, `integrated-two-enterprise-farmer/stage-6-sales.md:20` all quote the now-stale baseline; the broader "no profitability floor" is already recorded there.

## F-02 — High — No profitability floor in the reference gate, and baseline docs contradict the artifact

- **Where:** `scripts/check-reference-year.ts:40` (checks only equality of `profitable`), `:46-51` (numeric fields exclude `soldCropLots`/`cropSaleRevenueCents`); `lat.md/validity-evidence.md:11`; `lat.md/runner-scripts.md:11`; `agent-readiness/implementation-status.md:43-47`.
- **Evidence:** the gate passes 0/3 profitable seeds by design; current scripted seed 1 is −5,634,594¢. `lat.md/validity-evidence.md:11` says the baseline is "profitable on one of the three seeds" and later that the regenerated reference is unprofitable on all three. The v2 audits repeatedly claim the grain fix is absent and revenue is zero, but the current driver books 439,926¢ (code at `scripted.ts:571,590-594`). `implementation-status.md:43-47` claims the fix is present — that half is now correct.
- **Fix (prose):** once calibration supports it, add `profitCents > 0` on all fixed seeds to `check-reference-year.ts` and the V-gates; add `soldCropLots` and `cropSaleRevenueCents` to the compared fields so a zero-revenue year fails; rewrite `lat.md/validity-evidence.md:11` to describe the actual 0/3 artifact and the drying/delivery path; update `agent-readiness-v2/README.md:21` and the stale v2 stage-7 profit docs to stop claiming absent grain fix / zero revenue.
- **agent-readiness-v2 relevance:** already recorded as "no profitability floor" in `crops-only-farmer/stage-7-profit.md:8`, `pure-tenant-farmer/stage-7-profit.md:20`, `solo-diy-farmer/stage-7-profit.md:28`; the doc/artifact disagreement is also recorded at `solo-diy-farmer/stage-7-profit.md:28` — partly stale now because the driver was fixed.

## F-03 — High — "Invariants pass on every tick" is false under default settings

- **Where:** `src/farmbench/engine/facade.ts#endPhase` (:263-268), overriding `src/farmbench/engine/tick.ts#runTick` (:93); `lat.md/simulation.md#Tick ordering`; `lat.md/invariants.md`.
- **Evidence:** `validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night')`. Only 365 of 1460 ticks run `assertStateInvariants` in the no-op season. A mid-day invariant regression would not be caught until that day's Night close.
- **Fix (prose):** either make the default `endPhase` validate every tick and measure the cost against `PERFORMANCE_BUDGETS`, or add an explicit `validate: 'night' | 'every'` option and state the default in `lat.md/simulation.md#Tick ordering` (and in `README.md` driver docs) so the control does not imply 1460 invariant checks. Add a no-op probe with `FARMBENCH_VALIDATE=always` that asserts both paths yield identical state hashes.
- **agent-readiness-v2 relevance:** not isolated in v2; `integrated-two-enterprise-farmer/stage-7-profit-and-invariants.md` says invariants are checked on every tick/snapshot — currently true only for validated ticks.

## F-04 — Medium — Upkeep debt is unreachable in the standard no-op control; the haircut has no NAV caller

- **Where:** `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (:474-478 realism gate), `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` (:17-24), `src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual` (:342-360), `#assetDebtHaircutPct` (:219), `src/farmbench/tools/registry/finance.ts#get_upkeep` (:750).
- **Evidence:** `state.upkeep === null` at terminal; zero `UPKEEP_DEBT_ACCRUAL` notices; `assetDebtHaircutPct` appears only in public barrels, never in `scoring.ts`/NAV.
- **Fix (prose):** either wire `assetDebtHaircutPct` into the NAV machinery/structures buckets (with a `SCORING_POLICY_HASH` bump and golden review) or remove the documentation claim that deferred debt haircuts NAV; expose the debt ledger as a read-only field on `get_upkeep` under `standard` so the control can assert zero debt, and add a no-op assertion that deferred-debt postings are zero while the reserve posts 365 times.
- **agent-readiness-v2 relevance:** `risk-first-insurance-farmer/stage-3-prevention.md` item 4 already records the `get_upkeep` realism gate; the missing NAV haircut caller is additional.

## F-05 — Medium — Night postings are absent from the interactive observation; most settlement passes are conditional no-ops

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` postings filter (:785-802, assembled at :951-955); `src/farmbench/engine/finance-system.ts#createFinanceSystem` (:95-120).
- **Evidence:** at day 100 evening, `activity.postings.length === 0` while the ledger held that day's `Nightly household draw` and `Upkeep reserve`. Insurance, payroll, tax, interest and settlement-sweep passes posted nothing at all in 365 nights because the control has no policies/workers/debt/tax liability.
- **Fix (prose):** include the most recent Night's postings in `Observation.activity` (or add a `get_night_postings` read) with the Night tick, and label conditional passes as `not_applicable` in a settlement audit view so a control run can distinguish "posting skipped because no liability" from "pass never ran".
- **agent-readiness-v2 relevance:** not recorded; neighbouring `risk-first-insurance-farmer/stage-6-settlement.md` verifies the Night passes at the engine/predicate level, not via observation.

## F-06 — Medium — The no-op CLI control does not exercise persistence

- **Where:** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (:36, no `RunStore`); `README.md:33`; `src/farmbench/persistence/run-store.ts#openRunStore` (:261).
- **Evidence:** a manual 8-phase store probe wrote 9 snapshots + 8 day logs, reopened read-only and verified an archive (`verifies: true`), but the CLI no-op run reported only `{seed, steps, finalHash, navCents}` with no store or archive.
- **Fix (prose):** add a `--persist` (or `store-backed`) mode to the CLI no-op driver that opens `RunStore`, commits all 1460 phases, calls `scoreRunAtStop` and `writeRunArchiveManifest`, so a golden-style control actually covers the persistence/close path. Keep the default provider-free/deterministic path unchanged.
- **agent-readiness-v2 relevance:** not recorded in v2; `lat.md/persistence.md` expects the store to be part of the run lifecycle, which the no-op CLI skips.

## F-07 — Low — `readSnapshotStates` ordering invites a wrong "latest" read

- **Where:** `src/farmbench/persistence/run-store.ts#readSnapshotStates` (:573-585, `ORDER BY id` ascending).
- **Evidence:** `{limit: 1}` returned `tick: 0` (opening) while `readLatestSnapshot` returned `tick: 8`.
- **Fix (prose):** add an `order: 'asc' | 'desc'` option defaulting to commit order, or document at the interface that "latest" must use `readLatestSnapshot`. No behavior change needed for the control.
- **agent-readiness-v2 relevance:** none.

## F-08 — Low — Stale v2 claim that the grain-sale fix is absent

- **Where:** `agent-readiness-v2/README.md:21`, `crops-only-farmer/stage-7-profit.md`, `regenerative-no-till-cover-crop-farmer/stage-6-harvest-and-sale.md:27`, `solo-diy-farmer/stage-6-production-and-sale.md:26`; current code `src/farmbench/runner/scripted.ts:571,590-594`.
- **Evidence:** fresh `runScriptedFarmYear('1')` reported `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439,926`. The v2 folders say the fix is missing and revenue is zero; `agent-readiness/implementation-status.md:43-47` says it is present. The tree agrees with implementation-status, not v2.
- **Fix (prose):** refresh the affected v2 stage-7 documents to record the fix as present, and keep the baseline/profit findings tied to the regenerated artifact (F-01/F-02). Do not change the driver.
- **agent-readiness-v2 relevance:** this is itself the v2 record; it is stale on this one point while its broader "unprofitable / no floor" finding stands.
