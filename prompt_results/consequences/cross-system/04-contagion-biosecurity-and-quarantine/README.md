# Consequence audit 04 — contagion, biosecurity and quarantine

Audits how infection pressure and vector/material transfer become a herd- or flock-wide event, and how movement control, isolation, treatment, withdrawal, veterinary and food-safety gates, culling and disposal bound it. Disease truth is followed from persisted state, never from caller attestations.

## Scope

Contagion is audited as a cross-system mechanism; individual herds, the apiary and processors are coupling paths only. A biosecurity chain counts as complete only when infection, control, treatment and sale/disposal all read one persisted truth.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening |
| Observability / detail | `full` / livestock detail `herd` (pen-level rows reasoned with `cohort`/`individual` detail) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for inheritance and next-season carryover; `realism_v1` where per-pen detail matters |

## Evidence classes

- **source-verified** — read in current `src/farmbench` source for this audit.
- **committed-artifact** — non-test `lat.md/` documentation or the repo tree.
- **historical** — prior `prompt_results/` text (read from git history); probe ids only.
- **runtime-probed** — none. Runtime was **not re-probed**.

## Overall verdict

**Partially functional.**

Infection, quarantine, withdrawal, residue, hold, processor and disposal gates are all real persisted states with live readers, and the main sale gate is one authority across outlets. The verdict is held below "Fully functional" by one Medium shared-gate gap (zone distance can come from a caller and is skipped for unresolved non-avian herds), one Low helper-contract gap (processor acceptance takes caller booleans even though both call sites gate first), and one Low auditability gap (disease countdown has no absolute until stamp). The prior evasion-fine forgiveness finding is now resolved.

## Technical-support result

- Infection pressure: [[src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState]], [[src/farmbench/engine/state/herd-care-state.ts]] (`HerdDiseaseState`), [[src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE]].
- Cohort/flock: [[src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd]], [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]], [[src/farmbench/engine/livestock-tick-helpers.ts#settleMortality]].
- Movement/isolation: [[src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill]], [[src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd]], [[src/farmbench/engine/livestock-reportable.ts#standstillStatus]], `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`.
- Treatment/withdrawal: [[src/farmbench/engine/livestock-health.ts#recordTreatment]], `withdrawalTicksRemaining`, [[src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed]], `HerdState.antibioticScreenPositive`, `HerdState.milkHoldUntilTick`.
- Sale gate: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], `LIVESTOCK_SALE_GATE_CODES`, `livestockSaleEnablingTool`, `lotFoodSafetyBlock`, `livestockResidueTest`, `livestockLotWithdrawalBlock`.
- Food safety: [[src/farmbench/engine/food-safety.ts#residueTestOutcome]], `RESIDUE_TEST_FINE_CENTS`, [[src/farmbench/engine/food-safety.ts#traceabilityComplete]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], `UNSOUND_LOT_GRADES`, [[src/farmbench/engine/food-safety.ts#lotHoldActive]], `SharedConsumptionOutlet`, [[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]].
- Apiary: [[src/farmbench/engine/food-safety.ts#apiarySaleBlocked]], `honeyLotHoldUntilTick`, [[src/farmbench/engine/apiary-quality.ts#honeyGrade]], [[src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage]].
- Cull/disposal: [[src/farmbench/engine/waste-system.ts#deadStockDeadlineHours]], [[src/farmbench/engine/waste-system.ts#chargeWasteDuty]], `wasteInspectionOutcome`, [[src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance]], `processorSlotLedgerKey`, `meatChickenGrade`, `cullSettlementCents`.
- Observation: [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]], [[src/farmbench/engine/observe.ts#buildObservation]], [[src/farmbench/engine/care.ts#recordHerdDiagnostic]].

## Economic result

- Refusal is enforced before head or lot removal, and fines/processor cash/disposal duties post through [[src/farmbench/engine/ledger.ts#postLedgerEntry]] once-keyed.
- The evasion fine now credits `accounts_payable` for any unpaid remainder (`livestock-sale-gate.ts:399-411`), so a low-cash evasion is no longer forgiven.
- NAV ([[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#scoreFarmRun]]) reads the same diseased/withdrawn/quarantined state.
- The zone-distance gap (F1) can understate quarantine liability; the other findings do not currently mint cash.

## Coverage caveats

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout (committed-artifact).
- Seeds 2/3, 730 days and cohort/individual detail were reasoned from source; no replay was executed.
- No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.
- The older run in this folder was read from git history as historical evidence and replaced; its findings were re-verified in current source.
