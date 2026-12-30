# Verification

Source-derived verification on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime probe, test, lint, typecheck, `lat check`, full check or provider was run.**

## Non-re-probe statement

- Runtime was not re-probed. The prompt authorizes a minimal fixed-seed public-dispatcher probe only when explicitly authorized; no such authorization was supplied.
- Every "verified" label below means `source-verified` by reading the current module. No `runtime-probed` claim is made.
- Prior `prompt_results/` audits were used as historical leads only.

## Symbol anchors re-resolved

| Anchor | File | Symbol | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | yes | yes | yes | shared consumption gate |
| `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` | yes | yes | yes | 9 unsound grades |
| `src/farmbench/engine/food-safety.ts#lotHoldActive` | yes | yes | yes | hold predicate |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | yes | origin check |
| `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet` | yes | yes | yes | 7 outlet names |
| `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` | yes | yes | yes | per-outlet parity |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | authoritative live gate |
| `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` | yes | yes | yes | Night finance caller |
| `src/farmbench/engine/waste-system.ts#chargeWasteDuty` | yes | yes | yes | once-keyed duty |
| `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents` | yes | yes | yes | capped spill accrual |
| `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` | yes | yes | yes | 50,000c |
| `src/farmbench/engine/predation.ts#chooseDisposalMethod` | yes | yes | yes | render/compost/bury |
| `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` | yes | yes | yes | cost table |
| `src/farmbench/engine/predation.ts#uncollectedCarcassCount` | yes | yes | yes | death/dispose pairing |
| `src/farmbench/engine/community.ts#neighbourSaleBlock` | yes | yes | yes | shared gate reuse |
| `src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS` | yes | yes | yes | food_bank/town |
| `src/farmbench/engine/community.ts#deriveDonationTransferId` | yes | yes | yes | replay-safe id |
| `src/farmbench/engine/community.ts#resetFoodBankIntake` | yes | yes | yes | capacity only |
| `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` | yes | yes | yes | 1,000 |
| `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` | yes | yes | yes | bounds |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | yes | capacity/welfare gate |
| `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | yes | yes | yes | single head removal |
| `src/farmbench/engine/livestock-value.ts#processedLotProvenance` | yes | yes | yes | provenance |
| `src/farmbench/engine/livestock-value.ts#headAlreadyRemovedFromLot` | yes | yes | yes | no double removal |
| `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` | yes | yes | yes | cap + notice + once |
| `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor` | yes | yes | yes | coinsurance |
| `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss` | yes | yes | yes | recorded-loss requirement |
| `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` | yes | yes | yes | 30-day window |
| `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` | yes | yes | yes | crop indemnity |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` | yes | yes | yes | once per event/policy/year |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` | yes | yes | yes | once-only marker |
| `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` | yes | yes | yes | once per source/year |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | double entry |
| `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` | yes | yes | yes | includes fines/losses/charity |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | yes | yes | yes | balance guard |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | NAV fold |
| `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | yes | yes | yes | donation neutraliser |
| `src/farmbench/engine/scoring.ts#bankruptcyReason` | yes | yes | yes | single authority |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | hub |
| `src/farmbench/engine/facade.ts#stateHash` | yes | yes | yes | deterministic hash |
| `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | yes | yes | yes | validates before write |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | superset |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | closed schema |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | admission |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation |

## Source-derived checks that passed

1. `UNSOUND_LOT_GRADES` contains `unsound`, `spoiled`, `rotten`, `rotted`, `unsafe`, `rejected`, `condemned`, `contaminated`, `cull`; `lotGradeHoldQuarantineBlock` checks egg contamination, hold, quarantine, grade and `refusalReason`.
2. `lotConsumptionBlock` adds traceability and residue; `sharedOutletLotBlock` calls it for `donation`, `neighbour_sale`, `feed_diversion`, `custom_slaughter`, `salvage`, `insurance`, `collateral`; `BUSHEL_SETTLING_OUTLETS` = insurance/salvage/collateral.
3. `livestockSaleGate` is invoked from `animal-care.ts` (cull, process), `markets.ts` (send_to_processing, live sale), `registry-livestock-sales.ts` (live sale, product), `registry-livestock.ts`, `registry-livestock-depth.ts`.
4. `disposeRefusedLot` and `disposeContaminatedEggs` use `postOnceKeyedLedgerEntry` and filter `inventory`; disposal costs derive from `lotDisposalCostCents` (floor 2,500c, cap 50,000c).
5. `chooseDisposalMethod` charges the flat per-method cost once per herd disposal and records a dispose task; `uncollectedCarcassCount` pairs deaths to dispose tasks.
6. `deriveDonationTransferId` is engine-derived; `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` = 1,000; `assertFoodBankIntake` requires `remainingUnits <= dailyCapUnits`, unique transfer ids, and bounded points.
7. `resetFoodBankIntake` restores capacity but preserves `donations` and `donationStandingPoints`; `environmentalQualityBreakdown` neutralises donated standing.
8. `claimPayoutCents` returns 0 on late notice, inactive policy, or exhausted annual aggregate; `preventedPlantingPaidKey` provides exactly-once prevention-planting.
9. `postUncoveredObligation` posts once per `(source, yearIndex)` by application marker and ledger once-key; `bankruptcyReason` is the single terminal authority.
10. `assertStateInvariants` runs `assertWasteState`, `assertFoodBankIntake`, `assertInsuranceState`; `writeSnapshotImpl` calls it; no year-boundary clearing of unsound grades, holds, claim keys, standing or liabilities was found.

## Source-derived checks that failed (see findings)

- `advanceWasteInspectionNight` posts the full spill liability with no once key, in addition to `advanceWasteNightTick`'s capped accrual (F1).
- No source emits `NOTICE_TO_COMPLY` (F2).
- `community.ts` never passes `withdrawalActive` to the shared gate (F3).
- `wasteInspectionOutcome.standingHit` has no state writer (F4).
- `advanceWasteNightTick` uses `deadStockDeadlineHours(0.5)` (F5).
- `predationAlerts` skips herds without `herd.predation` (F6).
- No public tool gates `feed_diversion` / `custom_slaughter` / `salvage` beyond the advisory `resolveDroughtOutlets` (F7).
- `spillHoursElapsed` is day-granular (F8).

## Replay / year-boundary assertions (source-derived, not run)

| Assertion | Source basis | Result |
|---|---|---|
| Replaying `advanceWasteNightTick` for the same clock posts no second spill accrual | `wasteLiabilityStamp` + `wasteChargeOnceKey` + `programsState.applications` | source-verified |
| Replaying the full Night posts no second spill liability | `advanceWasteInspectionNight` has no once key | **fails source-verified** (F1) |
| Year rollover restores food-bank capacity without clearing donation history | `resetFoodBankIntake` returns `donations: previous.donations` | source-verified |
| Unsound grade/hold survives a year rollover | no code clears `grade`/`quarantine`/`refusalReason`/`residueTestResult` at year boundary | source-verified |
| Insurance claim keys survive a year rollover | ledger once keys and `programsState.funds` are not wiped at day 1; `nonCropSettledClaimKey` includes `yearIndex` | source-verified |
| Snapshot round-trip preserves waste/foodbank/standing | `writeSnapshotImpl` validates + writes all `extendedSystems`; `assertStateInvariants` on read | source-verified |
| Seeded repeat (seeds 2, 3) and 730-day behaviour | Not run; deterministic helpers take `seed`/`yearIndex` params | not re-probed |

## Committed-artifact references (historical/corroborating, not proof)

- `docs/reference/consequence-wheat-730d-baseline.json` — 730-day year-boundary/replay contract for wheat (not unsellable output).
- `tests/unit/waste-spill-liability-accrual.test.ts` — tests `advanceWasteNightTick` in isolation (does not cover the double-post).
- `tests/unit/waste-collection-year-aware.test.ts` — year-aware collection behaviour.
- `tests/unit/final-pest-manure-waste.test.ts` — includes manually injected `NOTICE_TO_COMPLY` notices, corroborating the missing producer.

## Summary

- Source anchors checked: 45 (all present/exported).
- Missing anchors: 0.
- Runtime probes: 0 (none authorized).
- Overall verdict: **Partially functional** (technical support); **Not verifiable** (economic result).

