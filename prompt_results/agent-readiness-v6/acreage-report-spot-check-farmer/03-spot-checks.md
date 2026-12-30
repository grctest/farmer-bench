# 03 — Spot checks

## Scope

On the payment day, trace `acreageSpotCheck` against `fsaPlantedAcresForCrop` evidence from standing crop, current-year field history, or base-acre fallback. Verify the 5% tolerance math, over/under-filing codes, zero-planted behaviour, withheld-payment notices, and whether harvested or leased acres can pass truthfully.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Tolerance constant | `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5`; used by `postFsaArcPlc` and `acreageSpotCheck` default | `src/farmbench/engine/programs.ts:922` | `source-verified` |
| Preview vs settlement parity | `fsaPaymentReadout` calls `acreageSpotCheck` (line 107–117) with the same `fsaPlantedAcresForCrop` evidence and `tolerancePct: 5`; `postFsaArcPlc` calls the same helper at line 1587 | `src/farmbench/engine/fsa.ts:106–118`; `programs.ts:1555–1595` | `source-verified` |
| Hard-coded tolerance (F-10) | readout uses literal `5` instead of `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | `src/farmbench/engine/fsa.ts:115` | `source-verified` |
| Evidence precedence | standing crop → current-year `fieldHistory` → `programs.baseAcres[cropKey]` | `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop` (line 1165) | `source-verified` |
| Harvested acres | harvest writes `fieldHistory` with `yearIndex` via `withHarvestHistoryOncePerCropYear`, so a harvested crop resolves through `field_history` | `src/farmbench/engine/crop-completion-harvest.ts:455–480` | `source-verified` |
| Leased acres | evidence sums `field.acres` over every held field, including leased parcels; no tenure filter | `programs.ts:1170–1195`; opening parcel `tenure: 'leased'` | `source-verified` |
| Tolerance math | `variancePct = round(|filed - planted| / planted * 10000) / 100`; passes when `<= 5` (symmetric) | `programs.ts#acreageSpotCheck` (line 1748) | `source-verified` |
| Under/over codes | over-filing → `FILED_EXCEEDS_PLANTED`; under-filing → `PLANTED_ACRES_MISMATCH`; both reject | `programs.ts:1780–1796` | `source-verified` |
| Zero planted | `plantedAcres <= 0` → `passed:false`, `PLANTED_ACRES_MISMATCH`, `variancePct:100` | `programs.ts:1760–1775` | `source-verified` |
| Zero-planted in settlement | because `fsaEligibility` fails when `baseAcres <= 0`, zero-planted with no base is withheld as `FSA_PLANTED_EVIDENCE_MISSING` (baseAcres=0) or `FSA_PAYMENT_WITHHELD` | `programs.ts:1558–1586` | `source-verified` |
| Withheld notice | one `NOTICE-FSA-SPOTCHECK-<crop>-<year>` per crop-year with code `ACREAGE_SPOT_CHECK_FAILED`; no state mutation | `programs.ts:1594–1614` | `source-verified` |
| Alert enabling tool (F-16) | notice code maps to `get_fsa_payment` (a read) rather than the corrective `file_acreage_report` | `src/farmbench/engine/observe-alerts.ts:5614` | `source-verified` |
| Recoverability | no re-payment after day 215; the only recovery path is to read `get_fsa_payment` (preview includes `acreageSpotCheck`) before day 215 and correct the report | `fsa.ts#fsaPaymentReadout`; `postFsaArcPlc` day-gate line 1516 | `source-verified` |
| Ledger / NAV | a failed spot check posts nothing; no payment entry is created | `programs.ts:1594–1614` | `source-verified` |

## Verdict for this stage

**Functional for the gate; partially functional for recovery.** The tolerance arithmetic, precedence, under/over codes, zero-planted handling, and preview/settlement parity are correct and source-verified. A harvested crop still passes through field history and leased acres are included, so truthful filings survive both. The gap is that a spot-check failure on day 215 is permanent for the year, and the post-failure notice points the agent at the read tool (`get_fsa_payment`) rather than `file_acreage_report` (F-16, Low); the only recovery is proactive use of the preview before day 215.

## Trace notes

- Base-acre fallback means an unplanted farm with base acres can file the base acreage and pass the spot check; that is consistent with base-acre ARC/PLC mechanics but means the "spot check" checks reported against base, not against a physical crop, when no stand or history exists.
- No invariant asserts that a filed `acreage_report` key is consistent with `fsaPlantedAcresForCrop`; the gate exists only in the readout and the day-215 Night pass.
- Evidence class: `source-verified`; runtime path not re-probed.

