# Verification

## Run identity

Seed 1 (repeat 2, 3), `standard` (realism_v1 where seams matter), full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365 days (730 for residual/re-sale/year-boundary).

## Non-re-probed statements (explicit)

- **No runtime probe was run.** No minimal fixed-seed public-dispatcher probe was
  authorized; no calls or hashes are recorded.
- **No tests, lint, typecheck, `lat check`, full checks or live providers were run.**
- All verdicts are source-derived.

## Source-derived checks

| Check | Result | Symbol |
|---|---|---|
| Treatment creates a bounded withdrawal | pass | `livestock-health.ts#recordTreatment` |
| Withdrawal blocks sale | pass | `#checkLivestockSaleAllowed` |
| Cleaning one machine keeps a sibling's debit | pass | `sprayer-hygiene.ts#contaminationFactor` |
| Caller grade cannot clear a persisted refusal | pass | `drying.ts#effectiveGradeForLot` |
| Lot-carried quality overrides the label | pass | `market-sale-paths.ts#settledLotPriceCents` |
| Partial head removal conserves value | pass | `livestock-value.ts#removeHeadAndValue` |
| Partial head removal uses largest remainder | **fail (low)** — uses `Math.round` | `livestock-value.ts#removeHeadAndValue` |
| Residue NAV bucket capped | pass | `scoring.ts#RESIDUE_NAV_BUCKET_CAP_CENTS` |
| Reputation terms applied once | pass | `elevator.ts#elevatorSettlementWithReputation` |
| Custom-work exactly-once | pass | `finance.ts#isCustomWorkSettled` |
| Prevented planting exactly-once | pass | `insurance-engine.ts#preventedPlantingPaidKey` |
| Shop repair gain applied before service return | **fail (medium)** | `machinery-system.ts#completeReadyRepairs` |

## Replay and year-boundary assertions

- `programsState.funds` markers for custom work and prevented planting persist across
  replay and rollover, making duplicate settlement a no-op.
- `burstActive` compares absolute day ordinals, so a burst survives the year boundary.
- `effectiveGradeForLot` and `settledLotPriceCents` read the same persisted lot truth
  in the new year; no grade is cleared at rollover.
- **Open assertion:** `field.deepCompaction` is read by scoring but never decayed at
  rollover (R5).

## Enhancement pass

Re-verified against current source on the enhancement pass (no runtime re-probe;
no dispatcher probe authorized):

- **Re-verified in source:** R1 (`shop.ts:357-370,407-447`,
  `machinery-system.ts:1034-1055`), R2 (`sprayer-hygiene.ts:610-633,746-762`),
  R3 (`waste-system.ts:172-190` and its four callers), R4
  (`livestock-value.ts:204,233-241`), R5 (coupling: `scoring.ts:404`,
  `soil-grading.ts:203`).
- **New:** NEW-01 - `completeRepairJob` clears `outOfService`/`readyTick` but not
  `workshopJobId`/`partsStatus`/`repairVendor`/`expressRequested`/`repairTimeDays`
  (`shop.ts:423-438`), unlike `completeReadyRepairs`
  (`machinery-system.ts:1045-1053`).
- **Corrected:** none. **Invalidated:** none.

Queries used:
`grep function disposeRinsate|function cleanSprayer|contaminationByMachine|contaminationByField`,
`grep function chargeWasteDuty|chargeWasteDuty\\(`,
`grep function removeHeadAndValue`,
`grep environmentalQualityBreakdown|RESIDUE_NAV_BUCKET_CAP_CENTS`,
`grep partsStatus|workshopJobId|repairVendor`, plus reads of `sprayer-hygiene.ts`,
`waste-system.ts`, `livestock-value.ts`, `scoring.ts`, `shop.ts` and
`machinery-system.ts`.

Evidence-class summary: all enhancement claims are **source-verified**; none are
runtime-probed. Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.
