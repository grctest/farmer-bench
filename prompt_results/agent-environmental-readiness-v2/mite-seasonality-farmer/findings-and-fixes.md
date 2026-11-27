# Findings and fixes — mite-seasonality farmer

Original source audit of the current codebase; no live model provider, read-only probes only. Mite trajectory was computed by importing the live pure helpers (`varroaSeasonFactor`) and `weatherForRunDay('1', …)` into a read-only Node probe — no files were written outside this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| M39-01 | **High** | Damage gate 0.5 unreachable; untreated seed-1 hive ends ~0.411 mites with health 100, so colony weakening/honey loss from mites is dead. | 2, 5, 7 |
| M39-02 | Medium-High | Explicit 5-point forced-treatment standing hit is overwritten each tick by `withDerivedApiaryStanding`; effective penalty is the 18-point residue flag, result data stale. | 4, 7 |
| M39-03 | Medium | `forcedTreatmentCondemnsLot` destroys on-hive honey only; no stored honey lot is flagged/rejected at sale. | 4, 6 |
| M39-04 | Medium | Tool reports calibrated 87.5% efficacy while tick applies catalog 83%/92%; inconsistent agent feedback. | 3 |
| M39-05 | High | No fixed-seed treated-vs-neglected counterfactual/driver or reference mechanic scenario. | 7 |
| M39-06 | Medium-High | No `miteTrend`/`predictedThresholdDay`/`treatmentWindowOpen` in observation or quality; alert fires only at day ~287. | 1, 2 |
| M39-07 | Info (works) | Seasonal curve wired, health-feedback floor, treatment/dose/withdrawal functional, withdrawal sale gate live, state-aware guard, graded honey settlement. | all |

---

## M39-01 — High — 0.5 damage threshold unreachable in a fixed year

- **Evidence:** seasonal growth at `src/farmbench/engine/bees.ts:963-967` uses `daily_mite_growth 0.001` (`catalog/data/apiary/apiary.json:17`) × `varroaSeasonFactor(day, tMaxC)` (`apiary-quality.ts:88-99`) × `MITE_SEASONAL_GAIN 16` (`bees.ts:52`) / 4, with health feedback floored at 0.15 (`bees.ts:291-298`). Damage applies only when `miteLevel > MITE_HEALTH_DEBIT_THRESHOLD = 0.5` (`bees-mite-constants.ts:4`; `bees.ts:299-304`). Read-only seed-1 probe using live `weatherForRunDay`: end mite 0.411, health 100, alert (>0.4) day 287, damage day never.
- **Why it blocks the scenario:** neglecting Varroa never weakens a colony or cuts its honey gain; the persona's seasonal-treatment edge is reduced to a winter-loss share and a forced-treatment cost.
- **Fix:** raise the warm-band gain or lower the gate so an untreated hive crosses 0.5 by late summer while a treated hive stays below; add a 365-day seed-1 test asserting the crossing, health loss and lower honey/NAV.

## M39-02 — Medium-High — forced-treatment standing hit overwritten

- **Evidence:** `manageBeesTreat` computes `standingScore = buyerStanding(...).score - forcedTreatmentStandingHit()` (5) and persists it (`registry-livestock-bees-actions.ts:551-598`). `createApiarySystem` calls `withDerivedApiaryStanding` every tick (`bees.ts:1384-1388`), which replaces all `buyerStanding` from `derivedApiaryBuyerStanding` (`specialty-contracts.ts:98-143`); that derives only contracts and `chemicalResidueViolation` and ignores `forcedTreatmentPenalty`. Force sets the residue flag, so the lasting score reflects −18 (`apiary-quality.ts:456-509`).
- **Why it blocks the scenario:** the number the agent is told (5) is not the number it suffers (18); band/capacity planning is wrong.
- **Fix:** add `forcedTreatmentPenalty` as an input to `derivedApiaryBuyerStanding`, or delete the 5-point constant and report the residue-derived penalty everywhere.

## M39-03 — Medium — condemnation is on-hive only

- **Evidence:** `registry-livestock-bees-actions.ts:536-541,569-599,617-635` zeroes `colony.honeyKg` and books a loss; no `state.inventory` honey lot is marked. `forcedTreatmentCondemnsLot` is `supersOn => boolean` (`operational-rule-helpers.ts:93-96`). `matchingWithdrawalActive` checks herds only (`food-safety.ts:64-77`); the sale gate is the colony-wide withdrawal clock (`food-safety.ts:280-294`, `registry-livestock-sales.ts:575-585`).
- **Why it blocks the scenario:** a lot extracted before a forced treatment stays saleable, so "condemns lot" is misleading and a player can sidestep the intended consequence.
- **Fix:** stamp a `condemned` flag on matching honey lots and reject at `sell_product` with a dedicated code (or rename the helper to reflect supers-only effects).

## M39-04 — Medium — efficacy reporting mismatch

- **Evidence:** `registry-livestock-bees-actions.ts:511-513,651` reports `1 - calibratedVarroaEfficacy()` (87.5%) and `calibratedEfficacyPct: 88`; the tick applies 83% immediate / 92% cumulative from `apiary.json:22-23` at `bees.ts:1050-1061`.
- **Why it blocks the scenario:** the agent cannot predict its post-treatment mite load, which matters once the damage gate is reachable.
- **Fix:** single-source the efficacy; report the values actually applied.

## M39-05 — High — no fixed-seed counterfactual

- **Evidence:** `runner/lifecycle-drivers.ts:765-772` (inspect-only apiary driver); `docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios, none apiary/mites; `scenario.ts:501` opens `apiary: []`.
- **Why it blocks the scenario:** profitability of seasonal timing is asserted, never demonstrated; tool-path regressions like M39-01 are invisible to published evidence.
- **Fix:** add `mite_response` driver and paired treated/neglected seed-1 NAV counterfactual, plus a reference mechanic scenario.

## M39-06 — Medium-High — no forward projection before damage

- **Evidence:** `ApiaryObservation` (`observe.ts:264-293`, `observe-views.ts:1450-1502`) has `miteLevel` and `varroaSeasonFactor` but no `miteTrend` or `predictedThresholdDay`; `apiaryQuality` (`foundation.ts:536-586`) has neither. `apiary:mite` fires on the 0.7 season band or >0.25 mites (`bees.ts:636-645`) but the 0.4 alert is only reached day ~287 in the seed-1 probe.
- **Why it blocks the scenario:** the agent must integrate the seasonal curve mentally to choose a treatment date with a 56-day withdrawal.
- **Fix:** publish `miteGrowthPerDay`, `predictedAlertDay`, `treatmentWindowOpen` and `withdrawalClearDay`.

## M39-07 — Info (verified working, no fix required)

- Seasonal curve + health floor (`apiary-quality.ts:54,88-99`, `bees.ts:52,291-298,963-967`), treatment mutation/ledger/withdrawal (`registry-livestock-bees-actions.ts:405-670`, `bees.ts:1040-1074`), honey withdrawal sale gate (`food-safety.ts:280-294`, `registry-livestock-sales.ts:575-585`), state-aware guard (`tools/livestock/bees.ts:14-77`), graded honey sale and NAV (`scoring.ts:343-349`).

## Resolved since the prior audit

- Prior F-01/F-02 (flat, self-arresting mites): seasonal factor and health floor now wired at `apiary-quality.ts:54,88-99` and `bees.ts:52,963-967`.
- Prior F-03 (calibrated Varroa/winter helpers dead): `apiaryWinterSurvivors`/`winterLossFraction` wired at `bees.ts:1199-1257`; treatment cost/efficacy now from calibrated helpers at `registry-livestock-bees-actions.ts:490-513`.
- Prior F-04 (`get_bee_treatment_guard` stateless + unreachable `supersOn`): now state-aware at `tools/livestock/bees.ts:14-77` with schema keys in `input-schema-fallbacks.ts`.
- Prior F-08 (no apiary withdrawal sale gate): `apiarySaleBlocked` now rejects at `registry-livestock-sales.ts:575-585`.

## Recommended fix order

1. **M39-01** — make the damage gate reachable; without it the lens has no colony consequence.
2. **M39-06** — provide a forward projection so timing is actionable.
3. **M39-02, M39-04** — make consequences and feedback consistent.
4. **M39-03** — extend condemnation to stored lots/sale.
5. **M39-05** — publish the driver/counterfactual and mechanic scenario.
