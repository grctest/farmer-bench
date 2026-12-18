# Findings and fixes: soil test → nitrate credit → recommendation

Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All findings below are **source-verified** static findings; no runtime probe was performed. Prior-audit text is **historical**.

Severity counts: **1 Critical, 2 High, 2 Medium, 1 Low.**

---

## F-01 (Critical) — Night settlement re-adds the measured nitrate to the pool and no consumer honours the settlement stamp

- **Where:** `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits` (`:552-556`: `nitrateGapKgHa = max(0, credit.measuredKgHa − soil.nitrateNitrogenKgHa)`; `appliedKgHa = min(credit.creditedKgHa, nitrateGapKgHa)`; `applyNutrientFlux` at `:557-563`). Consumer gap: `soilTestNitrateCredit` (`:485-526`) has no `nitrateCreditSettlement` guard; `observe.ts:771,953` and `registry-work-orders.ts:1620` also do not check it.
- **Why it matters:** `measureComposite` reads `soil.nitrateNitrogenKgHa` at sampling (`:791-794`), so the measurement is already in the pool. Topping the pool back up to the measured value re-credits N the crop took up or that leached. Because the stamp is per record, a second test that measures the topped-up pool opens the same gap again at the next Night. Meanwhile the same measurement is still subtracted from the N rate by both advice and the order. This is the exact multi-count failure the seam exists to detect and can inflate yield/quality via the stage-5 pool consumers.
- **Exact fix:** In `settleSoilTestNitrateCredits`, stop treating the measurement as an application: replace the `nitrateGapKgHa` top-up with a stamp-only reconciliation that records the credited amount without mutating `field.soil` (or, if a physical credit is genuinely intended, apply only a separately derived, non-measurement amount and add an invariant that `soil.nitrateNitrogenKgHa` never increases as a result of settling a test). Make `soilTestNitrateCredit` return `null`/zero when `record.nitrateCreditSettlement !== undefined`, and have `authoritativeCreditedNRecommendation`'s callers derive `soilNitrateLbNPerAcre` from the settled, stamped credit exactly once. Add a ledger/invariant assertion in `state/invariants.ts` that settlement cannot increase field N above the recorded measurement.
- **Positive regression:** A test whose current pool equals its measured value applies zero and leaves `field.soil` byte-identical; the advice rate nets one credit once.
- **Negative regression:** A test sampled before 20 days of crop uptake cannot lift the pool back to its measured value after uptake; a second test on the same nitrate adds no credit and the recommendation is unchanged.

## F-02 (High) — The same test is credited into the soil pool and again into the N recommendation after settlement

- **Where:** `soil-test.ts#settleSoilTestNitrateCredits:528-578` (pool write + stamp) vs `soil-test.ts#soilTestNitrateCredit:485-526` (no stamp check); consumers `src/farmbench/tools/registry/observe.ts:771,789-798,953` and `src/farmbench/tools/registry-work-orders.ts:1620,1652-1660`.
- **Why it matters:** After the Night applies/stamps the credit, the MRTN tool and the fertilizer-order guidance still subtract that test's nitrate from the rate. The no-double-count rule in `cornNitrogenRecommendation:643-650` protects only the soybean-embedded credit; there is no analogous guard for a settled soil test.
- **Exact fix:** Add a single `creditedNitrateForTest(state, field, test, clock): number` helper that returns `0` once `nitrateCreditSettlement` is stamped, and use its output for `soilNitrateLbNPerAcre` in both `observe.ts` and `registry-work-orders.ts`. Fold the helper into the F-01 fix so one credit has exactly one consumer (either the pool or the rate, never both).
- **Positive regression:** After settlement, the MRTN credit reflects only unsettled tests; the recommendation rate is unchanged by a second settlement.
- **Negative regression:** An unsettled test still produces a non-zero `adjustmentsApplied: ['soil_test_nitrate']` credit; a settled test produces exactly zero.

## F-03 (High) — Freshness/credit authority is split three ways for the same test

- **Where:** advice `observe.ts:768-777` (`soilTestNitrateCredit(..., field.cropStand !== undefined)`, uses `creditedKgHa`, 30-day half-life, local `KG_HA_TO_LB_ACRE` `:167`); order `registry-work-orders.ts:1617-1632` (`soilTestNitrateCredit(..., false)`, uses `measuredKgHa`, then `nitrateCreditDecay` with default `halfLifeDays = 60` from `nutrient-timing.ts:129-144`); settlement `soil-test.ts:546-550` (`field.cropStand !== undefined`, 30-day). `authoritativeCreditedNRecommendation` (`:463-483`) takes the credit as a caller input, so it cannot enforce one authority.
- **Why it matters:** For one 30-day-old test on a growing field, advice nets `0.5×measured` while the order nets `0.5^(30/60) ≈ 0.707×measured` — a ~41% relative discrepancy that changes the authoritative rate the agent acts on. A non-growing field is decayed on one path but not another.
- **Exact fix:** Introduce one exported authority in `soil-test.ts`, e.g. `creditedNitrateLbPerAcreFor(state, field, test, clock)`, that computes the freshness-weighted, growth-gated, single-half-life (30-day) credit in lb/ac and applies the `nitrateCreditSettlement` guard. Have `settleSoilTestNitrateCredits`, `observe.ts:771/953` and `registry-work-orders.ts:1620` all call it, delete the separate `nitrateCreditDecay` call in the work-order path (or pass the shared 30-day half-life and growth flag), and convert units with `core/units.ts#kilogramsPerHectareToPoundsPerAcre` instead of the local constant.
- **Positive regression:** Advice, order and settlement report the same `creditedKgHa` for one test and clock.
- **Negative regression:** A non-growing field is not decayed on any path; the order no longer uses the raw `measuredKgHa`.

## F-04 (Medium) — Latent second credit-to-soil mutation in the `soil_test` handler

- **Where:** `src/farmbench/tools/registry/field-work.ts#soil_test` (`:1268-1279` computes `creditedKgHa`; `:1305-1312` applies it to `candidate.soil` with `applyNutrientFlux`).
- **Why it matters:** This is a second writer of the nitrate credit to `field.soil` besides `settleSoilTestNitrateCredits`. It is currently unreachable because `resultsAvailable` is false at submission (turnaround ≥1 business day) and `replay` nulls the credit, but any future same-day/express result or refactor would double-apply the credit with no guard.
- **Exact fix:** Remove the `creditedKgHa` soil mutation from the `soil_test` handler (keep `appliedNitrateCreditKgHa` as an advisory disclosure sourced from the single authority) and delegate all pool writes to `settleSoilTestNitrateCredits`.
- **Positive regression:** The `soil_test` handler changes only `soilTests`, cash, ledger and optional worker state — never `field.soil.nitrateNitrogenKgHa`.
- **Negative regression:** A forced-available test result cannot change the soil pool through `soil_test`; only the Night settlement can, and it is one-shot.

## F-05 (Medium) — Sampling labour is skippable when no worker is bound

- **Where:** `src/farmbench/tools/registry/field-work.ts#soil_test:1167-1231` (`boundWorkerId === ''` → `sampledWorker = undefined` → no hours charged; the tool description explicitly says "instead of free owner time").
- **Why it matters:** Unlike scouting (which charges owner hours), a test can be submitted with zero labour cost, weakening the "costs money and time" premise and the "a work order binds the sampling labour" gate.
- **Exact fix:** In the `soil_test` invoke, default to owner hours when `boundWorkerId === ''`: add `workerHours` to `extendedSystems.wellbeing.workedHoursToday` (clamped by the owner daily cap) and disclose it in the result, mirroring `scout_field`. Keep worker-bound behaviour unchanged.
- **Positive regression:** A test with no `workerId` charges the published owner-hour default against the daily owner-hour budget.
- **Negative regression:** A bound worker charges only that worker's hours/fatigue/pay, never owner hours in addition.

## F-06 (Low) — Imprecise quality-consumer citation

- **Where:** Prompt `§4` cites `src/farmbench/engine/yield.ts#biologicalYield` as the N→quality consumer (`yield.ts:29-34` is only `potential × dailyQualityProduct`). The direct N couplings are `src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor` (`:89-122`), `#barleyProteinPctFromNitrogen` (`:129-147`), the `nitrogenStressFactor` call (`:260`) and `src/farmbench/engine/crop-quality.ts#potatoExcessNitrogenGradeFactor` (`:122`).
- **Why it matters:** A reader following the cited symbol cannot locate the credit-to-quality coupling; documentation-only, no engine defect.
- **Exact fix:** Update the prompt/design citation for this seam to name `crop-nutrients.ts#applyCropNutrientUptake`, `#nitrogenFruitSetFactor` and `#barleyProteinPctFromNitrogen` (with `yield.ts#biologicalYield` as the final quality multiplier). No source change is needed in the engine.
- **Positive regression:** The cited symbol exists and contains the N-quality coupling it claims.
- **Negative regression:** A doc-link/symbol check against the old citation fails, prompting the correction.

---

## Resolved since prior audit (do not re-report as open)

All entries below are **source-verified** in the current tree; prior text is **historical**.

- `createSoilTestRecord` derives composites from `field.soil` with no caller nitrate input (`soil-test.ts:353-437`, `measureComposite:777-891`); freshness weighting is live (`:516-518`). **Holds.**
- `stripTrialAlerts` publishes the Night-coupled cadence — called from `observe-alerts.ts:3013` (definition `strip-trials.ts:409`). **Holds.**
- `zoneStandPlanterParity` is defined in `crop-zones.ts:603` and has no caller outside its module (grep across `src/`). **Holds.**
- "Ledger-bypassing cash update" (prior F-4-class caveat): **not substantiated in current source.** `field-work.ts:1243-1259` posts a balanced `professional_fees`/`cash` debit-credit for `test.costCents`, and `:1283-1286` mirrors `finance.cashCents` by the same amount, satisfying `state/invariants.ts:247,:1235` (`accountBalanceCents(ledger,'cash') === finance.cashCents`, `ledger.ts:418-435`). The same pattern is used by `water.ts`, `compliance.ts` and others. No finding.
- One-shot settlement stamp invariant (`soil-test.ts:540-545`, `assertSoilTestRecord:661-672`) — confirmed working per record; the remaining issues are in the top-up arithmetic and consumers (F-01/F-02), not the stamp.

## Prior-report mapping (historical → current)

- prior F-01 (settlement tops pool to measurement) → current **F-01** (Critical).
- prior F-02 (test credited to pool and recommendation) → current **F-01/F-02**.
- prior F-03 (freshness differs by caller) → current **F-03** (High).
- prior F-04 (optional sampling labour) → current **F-05** (Medium).
- prior F-05 (stale quality-consumer citation) → current **F-06** (Low).
- prompt-note F4 "ledger-bypassing cash update" → not a current finding (see Resolved).
- prompt-note F6 "latent second credit mutation" → current **F-04** (Medium).
