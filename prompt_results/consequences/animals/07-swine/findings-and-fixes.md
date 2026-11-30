# Findings and fixes — swine

All findings are source-derived. None is a runtime claim.

## SW-01 — High — no dedicated pork carcass grade

- **Finding:** `src/farmbench/engine/livestock-processing.ts` exports `beefCarcassGrade`, `meatChickenGrade` and `calfCullGrade` but no `swine`/`pork` grade. `processorDeliveryAcceptance` returns `grade: input.carcassGrade ?? 'A'`, and the only live caller (`src/farmbench/tools/livestock/registry-livestock-depth.ts`) omits `carcassGrade`, so an out-of-condition pig is not downgraded by a pig-specific grade. Welfare floor, weight bounds and withdrawal still gate the sale, so the defect is a material valuation gap, not a free-sale exploit.
- **Fix:** Add `swineCarcassGrade(input: { avgWeightKg, conditionScore, healthPct, quarantine })` to `src/farmbench/engine/livestock-processing.ts`, persist the grade on the herd/lot seam, and pass it from `src/farmbench/tools/livestock/registry-livestock-depth.ts` and `src/farmbench/tools/registry/markets.ts` into `processorDeliveryAcceptance`; remove the `'A'` default for meat species.
- **Positive regression:** Condition-3, healthy, in-weight `swine` → grade reflects the published curve; `cullSettlementCents` pays that grade once; `computeNav` shows the honest value.
- **Negative regression:** Thin, sick, over-dense or withdrawn `swine` → grade downgraded/refused at both `sell_product` and `send_to_processing`; relabeling as `pig`/`hog` cannot restore prime grade.

## SW-02 — High — pen-to-pen contagion intentionally absent

- **Finding:** `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` uses only a pen's own pressure (documented in `lat.md/livestock.md`), so a clean neighbouring pen cannot be infected by a diseased one through shared workers/water as the prompt requires. Cross-herd pressure exists only through the optional `introductionMultiplier` on `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` fed by barn hygiene/deadstock in `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`.
- **Fix:** Introduce a bounded, seed-derived neighbour pressure input on `advanceHerdDisease` computed from adjacent pens' `HerdState.disease.severity` and shared water/fence seams, clamped to the existing `Math.max(1, introductionMultiplier)` path so density math and determinism remain intact; expose it in `get_herd_status`.
- **Positive regression:** Two adjacent pens, one infected, improved biosecurity/barn hygiene → neighbour pressure bounded and visible; treated pen reduces pressure.
- **Negative regression:** One neglected infected pen with shared worker → second pen's `annualRisk` rises and quarantine persists; no infection appears in an unconnected pen.

## SW-03 — Medium — no swine-specific fire or spill state mutation

- **Finding:** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` has a generic `barn_fire` playbook with `lossPerDayCents: 45_000`, but no writer ties a barn/manure/feed fire or spill to `HerdState.head`, `healthPct`, manure debt or facility condition on the audited swine chain. The prompt asks to record this gap explicitly rather than infer one from manure accrual.
- **Fix:** Add a seeded swine fire/spill incident handler that mutates the affected `HerdState` and manure facility, posts a bounded liability through `postLedgerEntry`, and publishes an `enablingTool` in observation.
- **Positive regression:** Paid fire-response actions limit head loss and liability; facility condition and herd health post once.
- **Negative regression:** Ignited confinement barn → real head loss and manure-source contamination persist; no phantom capacity or free clean-up appears.

## SW-04 — Low — `herdRationStatus` has no live caller

- **Finding:** `src/farmbench/engine/livestock-ration.ts#herdRationStatus` computes ration completeness, feed/water days and gain-per-kg, but a source-wide search finds no caller in tools, observation or Night. Ration gaps are instead surfaced through `evaluateRation` in `src/farmbench/engine/livestock-husbandry.ts`. This is helper/doc drift, not a missing consequence.
- **Fix:** Call `herdRationStatus` from `get_herd_status` in `src/farmbench/tools/registry/foundation.ts` so the published status matches the documented helper, or remove the helper and its prompt anchor.
- **Positive regression:** A complete four-component swine ration shows `rationComplete: true` and honest days-remaining in `get_herd_status`.
- **Negative regression:** A missing `soy-meal`/`mineral-mix` component shows `rationComplete: false` before the sale gate, with no silent reset.

## SW-05 — Medium — no paid pen-density recovery seam

- **Finding:** Density is charged through `assessBunkSpace`, `herdWelfare` and `advanceHerdDisease`, and `PEN_CLEANING_INTERVAL_DAYS` governs care, but there is no persisted `penDensityDebt` and no paid "thin/clean pen" recovery action that clears density-linked welfare debt. Recovery is only the one-time head reduction via depopulate/cull.
- **Fix:** Add a bounded paid pen-remediation action on `MANAGE_LIVESTOCK_ACTIONS` that stamps a cleaning task and reduces a persisted density-stress accumulator without erasing mortality or disease history.
- **Positive regression:** Over-dense pen remediated and charged once → intake discount and space points recover over the published interval.
- **Negative regression:** Repeated remediation calls in one phase cannot double-heal or double-charge; prior disease and debt remain visible.

## SW-06 — Low — prompt anchor names a non-exported schema alias

- **Finding:** `src/farmbench/catalog/schemas.ts#ClosedAnimalIdSchema` is a private `const` (line 337), not an exported symbol as the anchor list implies; the exported authority is `AnimalIdSchema`. No functional defect; documentation drift only.
- **Fix:** Either export `ClosedAnimalIdSchema` or update the prompt anchor to `AnimalIdSchema` in the consequence prompt text (not performed in this source-only audit).
- **Positive regression:** Catalog validation still rejects a unknown species id through `AnimalIdSchema`.
- **Negative regression:** A caller-supplied `"pork"`/`"swine_finish"` species label cannot mint a new catalog id; aliases normalize in `normalizeLivestockSpeciesId`.

## Verified as current (not findings)

- `buyLivestock` cap enforcement: `HERD_CAPACITY_CAPS.swine = 100`, `MAX_SOW_HEAD = 8`, `WORKING_DOG_LIMIT_EXCEEDED` separation, and `USE_APIARY_TOOL` rejection of `bees`. Source-verified.
- `advanceHerdForTick` → `settleMortality` is the only nightly head-loss writer; `survivorsAfterDays` is advisory. Source-verified.
- `advanceHerdDisease` clamps density to `[0,2]`, converts annual risk to a daily draw, stamps 14-day quarantine and decays severity. Source-verified.
- `evaluateRation`, `rationSwitchPenalty` (7 days), `assessBunkSpace` (`BUNK_CM_PER_HEAD.swine = 30`), `sizeWater`, `assessFeedHazard`, `heatFactorForHerd`, `assessColdWetNewborn`, `assessCreepZone`, `cullPriceCurve` all exist with live callers. Source-verified.
- `penManureKgPerDay`, `penManureZoneSpread`, `applyPenManureZoneSpread`, `MANURE_CAPTURE_SHARE`, `DAILY_MANURE_KG_PER_HEAD.swine` are real and coupled to zoned fields. Source-verified.
- `sweepMmpDeadlines`, `recordViolation`, `INSPECTION_FINE_CENTS`, `MMP_LATE_PENALTY_CAP_CENTS` are live Night/finance seams. Source-verified.
- `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES`, `livestockSaleEnablingTool`, `IGNORED_MOVEMENT_CLEAR_FLAGS`, `processorDeliveryAcceptance`, `processorCapacityGate`, `processorDailyCapacity`, `cullSettlementCents`, `auctionSale` and `DELIVERY_WELFARE_FLOOR = 50` are live and share state-derived truth. Source-verified.
- `careStatus`, `daysSinceFed`, `daysSinceWater`, `PEN_CLEANING_INTERVAL_DAYS = 7`, `penCleaningDueDays`, `herdIsNeglected` are ledger-derived and observable. Source-verified.
- `postLedgerEntry`, `assertLedgerBalanced`, `accountBalanceCents`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertNavBreakdownReconciles` are the single settlement/NAV path. Source-verified.
- Year rollover is handled by `advancePhase` (`yearIndex + 1`, `day: 1`) with no reset of `HerdState`, ledger, disease, withdrawal or `apiaryColonyHighWater` in the audited chain. Source-verified.
