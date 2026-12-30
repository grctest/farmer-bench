# Gate 9 — Settled and durable

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Partial.** Lot removal, donation ids, fines, indemnity, liabilities and NAV post once and survive snapshots/replay/year rollover; the spill liability double-post and the unreachable notice-fine break exactly-once settlement for that path.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `donate`, `dispose_contaminated_eggs`, `sample_lot`, `contain_spill`, `claim_non_crop_loss`, `claim_prevented_planting`, `sell_*` |
| Engine mutation | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `postUncoveredObligation`, `postEvasionFine`, `disposeRefusedLot` |
| Scheduler / Night caller | `advanceWasteNightTick` (once markers + once keys), `advanceDisposalCompounding` (per-death night key + high-water), `resetFoodBankIntake`, `settleDuePreventedPlanting` |
| Persisted state | `ledger.postings[]` (with `onceKey`), `programsState.funds` (claim keys, `wasteLiabilityPostedKey`), `programsState.applications` (markers), `inventory[]` filtered |
| Observation / alert | Notices carry amounts and ids |
| Recovery action | Replays are idempotent (see below) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | `assertLedgerBalanced`; `computeNav` derives from the same postings; `assertStateInvariants` on tick and persisted read |
| Exact symbol | `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#assertLedgerBalanced`; `finance/obligations-night.ts#postUncoveredObligation`; `insurance-engine.ts#preventedPlantingPaidKey`; `non-crop-insurance.ts#nonCropSettledClaimKey`; `waste-system.ts#wasteLiabilityStamp`, `#wasteChargeOnceKey`; `scoring.ts#computeNav`; `state/invariants.ts#assertStateInvariants` |

## Exactly-once checks (source-verified)

| Settlement | Guard | Durable across replay/year? |
|---|---|---|
| Refused lot disposal | `refused-lot-disposal:<lot.id>` once key | Yes (ledger). Lot removed so a second call returns `NO_SUCH_LOT` |
| Contaminated egg disposal | `contaminated-egg-disposal:<lot.id>` | Yes |
| Evasion fine | `livestockEvasionFineOnceKey(movementId)` + `extendedSystems.livestockEvasionFines` map | Yes; heals map from the ledger marker |
| Spill liability (`advanceWasteNightTick`) | `wasteLiabilityStamp(spill, clock)` application marker + `wasteChargeOnceKey('spill-penalty', spill:year:day:phase)` + cumulative `wasteLiabilityPostedKey` (not year-scoped) | Yes |
| Spill liability (`advanceWasteInspectionNight`) | **No once key; no marker** | **No — double-posts each Night and on replay** |
| Waste inspection duty | `waste_inspection_duty:year:day:kind` marker + `settlement:waste:inspection-duty:year:day:kind` | Yes |
| Notice-to-comply fine | `waste_notice_fine:year:day` marker + `settlement:waste:notice-fine:year:day` | Reachable only if a notice exists (no producer) |
| Collection | same-day replay returns 0c | Yes |
| Donation | `transferId` uniqueness check + `duplicate` guard | Yes (`donations` survive reset; per-day id) |
| Non-crop claim | `nonCropSettledClaimKey` in `programsState.funds` + annual cap key | Yes |
| Prevented planting | `preventedPlantingPaidKey` + cumulative/policy acreage keys | Yes |
| Uncovered obligation | `UNCOVERED_OBLIGATION_PREFIX<source>:<year>` marker + once key | Yes |

## Invariants and snapshot durability

- `assertStateInvariants` fans out to `assertWasteState`, `assertFoodBankIntake`, `assertInsuranceState`, `assertLivestock` (registered in `state/invariants.ts:147-195`).
- `writeSnapshotImpl` calls `assertStateInvariants` before writing; `facade.ts` hashes (`stateHash`) and validates on read; body state is serialized losslessly (no field is stripped to degree-zero).
- There is no year-boundary wipe of unsound lot state, holds, claim keys, standing or liabilities (see gate 5).

## Defects

1. **Spill liability double-settles.** `advanceWasteInspectionNight` (scheduler Night) posts the full `pollutionLiabilityCents` via `payOrAccrue` with no once key, while `advanceWasteNightTick` (finance Night) posts its capped accrual. Both read the same spill. Because the inspection path has no once key, replaying the same Night also double-posts.
2. **Notice-to-comply settlement cannot run** (no notice producer), so the once-keyed path is untestable in a normal run.

## Gate outcome

**Partial** — exactly-once settlement holds for the listed paths except the spill double-post; notice-to-comply is unsettleable.

