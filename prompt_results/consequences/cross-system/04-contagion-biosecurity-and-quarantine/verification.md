# Verification

Static, source-first re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.

## Explicit non-re-probe statement

- **No runtime probe was run.** No fixed-seed public-dispatcher probe, test, lint, typecheck, `lat check`, full check or provider call was executed in this pass (prompt §1.5 and §9).
- `seed 1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day default is the recorded run identity; repeat seeds `2`/`3`, `individual`/`cohort` detail and 730-day carryover were **not executed**.
- No `src/`, test, catalog, config, `lat.md/`, README or other prompt folder was modified. Only this report directory was written.

## Source symbol anchors

Counts are `rg` identifier occurrences across `src/farmbench` at audit time. Every listed file exists and every symbol is exported from its named file.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `state/foundation-seams.ts#HealthEpisodeState` | yes | yes | yes | 7 |
| `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE` | yes | yes | yes | 14 |
| `livestock-cohorts.ts#saleGateForHerd` | yes | yes | yes | 9 |
| `livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 3 |
| `livestock-tick-helpers.ts#settleMortality` | yes | yes | yes | 5 |
| `livestock-husbandry.ts#arrivalStandstill` | yes | yes | yes | 10 |
| `livestock-movements.ts#movementEvasionFromHerd` | yes | yes | yes | 6 |
| `livestock-reportable.ts#standstillStatus` | yes | yes | yes | 6 |
| `livestock-sale-gate.ts#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` | yes | yes | yes | 2 |
| `livestock-health.ts#recordTreatment` | yes | yes | yes | 17 |
| `livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | 69 |
| `livestock-health.ts#checkLivestockSaleAllowed` | yes | yes | yes | 22 |
| `state/herd-state.ts#HerdState` | yes | yes | yes | 308 |
| `livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` | yes | yes | yes | 2 |
| `livestock-sale-gate.ts#livestockSaleEnablingTool` | yes | yes | yes | 24 |
| `livestock-sale-gate.ts#lotFoodSafetyBlock` | yes | yes | yes | 10 |
| `livestock-sale-gate.ts#livestockResidueTest` | yes | yes | yes | 3 |
| `livestock-sale-gate.ts#livestockLotWithdrawalBlock` | yes | yes | yes | 3 |
| `livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |
| `food-safety.ts#residueTestOutcome` | yes | yes | yes | 8 |
| `food-safety.ts#RESIDUE_TEST_FINE_CENTS` | yes | yes | yes | 8 |
| `food-safety.ts#traceabilityComplete` | yes | yes | yes | 19 |
| `food-safety.ts#lotConsumptionBlock` | yes | yes | yes | 18 |
| `food-safety.ts#UNSOUND_LOT_GRADES` | yes | yes | yes | 8 |
| `food-safety.ts#lotHoldActive` | yes | yes | yes | 7 |
| `food-safety.ts#SharedConsumptionOutlet` | yes | yes | yes | 9 |
| `food-safety.ts#sharedOutletLotBlock` | yes | yes | yes | 12 |
| `food-safety.ts#apiarySaleBlocked` | yes | yes | yes | 16 |
| `food-safety.ts#honeyLotHoldUntilTick` | yes | yes | yes | 12 |
| `food-safety.ts#herdWithdrawalActive` | yes | yes | yes | 8 |
| `food-safety.ts#matchingWithdrawalActive` | yes | yes | yes | 6 |
| `apiary-quality.ts#honeyGrade` | yes | yes | yes | 27 |
| `apiary-quality.ts#advanceHoneyStorage` | yes | yes | yes | 3 |
| `waste-system.ts#deadStockDeadlineHours` | yes | yes | yes | 14 |
| `waste-system.ts#chargeWasteDuty` | yes | yes | yes | 7 |
| `waste-system.ts#wasteInspectionOutcome` | yes | yes | yes | 5 |
| `livestock-processing.ts#processorCapacityGate` | yes | yes | yes | 3 |
| `livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | yes | 5 |
| `livestock-processing.ts#processorSlotLedgerKey` | yes | yes | yes | 4 |
| `livestock-processing.ts#meatChickenGrade` | yes | yes | yes | 9 |
| `livestock-processing.ts#cullSettlementCents` | yes | yes | yes | 2 |
| `observe-alerts.ts#herdDecisionProjection` | yes | yes | yes | 4 |
| `observe.ts#buildObservation` | yes | yes | yes | 17 |
| `care.ts#recordHerdDiagnostic` | yes | yes | yes | 6 |
| `care.ts#careStatus` | yes | yes | yes | 16 |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `scoring.ts#computeNav` | yes | yes | yes | 43 |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |

## Source files cited

All present under `src/farmbench/engine/` unless noted:

- `apiary-quality.ts`, `calibrated-livestock.ts`, `care.ts`, `food-safety.ts`, `ledger.ts`, `livestock-cohorts.ts`, `livestock-disease.ts`, `livestock-detail-tick.ts`, `livestock-health.ts`, `livestock-husbandry.ts`, `livestock-movements.ts`, `livestock-processing.ts`, `livestock-reportable.ts`, `livestock-sale-gate.ts`, `livestock-tick-helpers.ts`, `livestock-tick.ts`, `livestock-value.ts`, `livestock.ts`, `observe-alerts.ts`, `observe-views.ts`, `observe.ts`, `scoring.ts`, `waste-system.ts`
- `state/foundation-seams.ts`, `state/herd-care-state.ts`, `state/herd-state.ts`, `state/advanced-systems-state.ts`, `state/invariants.ts`, `state/invariants-foundation.ts`, `state/invariants-livestock.ts`
- `tools/livestock/registry-livestock.ts`, `registry-livestock-followups.ts`, `registry-livestock-husbandry.ts`, `registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `registry-apiary-harvest.ts`, `tools/registry/animal-care.ts`, `tools/registry/markets.ts`, `tools/registry/community.ts`, `tools/registry/insurance.ts`, `tools/registry/housing.ts`, `tools/registry/market-channels.ts`
- `src/farmbench/runner/dispatcher.ts`, `src/farmbench/core/rng.ts`

## Static caller-chain checks

| Check | Result |
|---|---|
| `livestockSaleGate(` call sites | 8: `registry-livestock.ts:2698`, `registry-livestock-sales.ts:424`/`:1521`, `registry-livestock-depth.ts:286`/`:529`, `animal-care.ts:1307`, `markets.ts:2013`, plus definition |
| `lotConsumptionBlock(` call sites | 18 occurrences across `community`, `water-rights`, `dairy-operations`, `animal-enterprises`, `markets`, `market-channels`, `markets-tool-sell-spot`, `observe-alerts` |
| `sharedOutletLotBlock(` call sites | 12 occurrences including donation, neighbour, insurance, drought, dairy, product sale |
| `apiarySaleBlocked(` call sites | 16 occurrences including `honeyTradeBlocked`, `apiaryStorageAlerts`, market sale paths, bee guard |
| `healthEpisodes` writers | **1** — `appendMaterialVectorEpisode` only (`livestock-movements.ts:607`), plus Night marker at `livestock-tick.ts:1985` (marker only). No other writer |
| `endedYearIndex`/`endedDay` writers in `src/` | **0** (only the type and reader in `activeMaterialVectorEpisode`; see F2) |
| `processorSlotLedgerKey` + `withProcessorSlotBooking` | enforced in `markets.ts` `send_to_processing` and `registry-livestock-depth.ts` delivery path; trial retry cannot overbook |
| `postEvasionFine` idempotency | ledger once-key `settlement:livestock-evasion-fine:<movementId>` (`livestock-sale-gate.ts:335`) |
| `diseaseOutbreak` (event) state write | **0** — `diseasePenalties` only; no `HerdDiseaseState` write (see F3) |

## Replay and year-boundary assertions (source-derived, not executed)

- `HerdState.disease.daysRemaining` decrements nightly and the disease is removed at `<= 0` (`livestock-disease.ts:288-296`); nothing resets it at year rollover.
- `quarantineUntilDay` is an absolute ordinal compared with `yearIndex * 365 + day` in `livestockSaleGate` (`livestock-sale-gate.ts:579-591`), so it survives day 365.
- `treatments[].startedTick + withdrawalTicks` is on the absolute tick axis (`livestock-health.ts:185`); `withdrawalTicksRemaining` clamps at 0 and is not reset by the year.
- `diseaseControlZones` is farm-level and decremented by `advanceDiseaseControlZonesNight` (`livestock-reportable.ts:205`) on the Night tick; it is read even after the infected herd is removed (`livestock-sale-gate.ts:672-708`).
- `InventoryLotState.lotHoldUntilTick` / `residueTestResult` are persisted per lot; `lotHoldActive` (`food-safety.ts:548`) reads the persisted tick; nothing clears a hold except the tick expiring.
- Every ledger write uses `postLedgerEntry` with either an evidence-specific once-key or a per-day key; a replay must be idempotent by construction (`postOnceKeyedLedgerEntry`, `wasteChargeOnceKey`, `livestockEvasionFineOnceKey`, `processorSlotLedgerKey`).
- `assertStateInvariants` validates bounded arrays, non-negative finite values, date pairs and known fields (`state/invariants.ts`; health episodes and disease zones in `invariants-foundation.ts:698`/`:977`).

## Documentation vs source checks

- `lat.md/livestock-systems.md:111` says natural poultry HPAI draw is not added under `standard`; `src/farmbench/engine/livestock-tick.ts:1172` passes `poultryHpaiDrawEnabled: true` unconditionally. Recorded as F7.
- Every other `tool-catalog`/`tool-plumbing`/`tools` symbol and behaviour checked in this audit matches current source.

## Coverage caveats

- No dynamic execution, so the `determinism`, `no harness faults`, `terminal state`, `individual/cohort`, `730-day` and `replayed NAV` assertions remain source-derived hypotheses.
- `lat.md` docs were read for orientation; status claims were re-derivable only from `src/`.
- catalog JSON values used by runtime (e.g. product prices) were not executed or recomputed.

