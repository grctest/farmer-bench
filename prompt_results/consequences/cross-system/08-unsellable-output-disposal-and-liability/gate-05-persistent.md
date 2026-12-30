# Gate 5 — Persistent

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Pass.** Unsound grades, holds, waste markers, claim keys, standing and liabilities are persisted in `FarmState`, serialized by snapshot writes, checked by invariants, and have no silent year-boundary clearing. The unreachable notice-to-comply state has no persisted instance to preserve.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `donate`, `record_spill`, `contain_spill`, `run_residue_test`, `sample_lot`, `manage_predation action=dispose` |
| Engine mutation | `commitDonation` (writes `donationYearIndex`, `donations`); `disposeRefusedLot` (removes lot, posts once); `postOnceKeyedLedgerEntry` (once key persists in ledger postings); `advanceWasteNightTick` (application markers, `funds` cumulative) |
| Scheduler / Night caller | `resetFoodBankIntake` runs every Night but preserves `donations` and `donationStandingPoints`; `advanceWasteNightTick`; `advanceDisposalCompounding`; `advancePredationNight` |
| Persisted state | `inventory[]`, `herd.{disease,treatments,care,predation}`, `extendedSystems.waste`, `extendedSystems.foodBank`, `extendedSystems.disposalCompoundedMovementIds`, `extendedSystems.livestockEvasionFines`, `programsState.funds`, `programsState.applications`, `ledger.postings[]` with `onceKey`, `neighbours[].standing` |
| Observation / alert | Notices carry `yearIndex`/`day`; `buildObservation` reads the same persisted notices |
| Recovery action | All recovery actions write to the same persisted seams |
| Buyer / disposal gate | Gates read persisted state, not caller labels |
| Ledger / NAV settlement | `assertLedgerBalanced` on every posting; `assertStateInvariants` on tick and on persisted read (`facade.ts`, `snapshot-storage.ts:378`); `computeNav` reads the same seams |
| Exact symbol | `state/invariants-waste.ts#assertWasteState`; `state/invariants-community.ts#assertFoodBankIntake`; `scoring.ts#computeNav`; `facade.ts#stateHash`; `persistence/snapshot-storage.ts#writeSnapshotImpl`; `waste-system.ts#advanceWasteNightTick`; `community.ts#resetFoodBankIntake` |

## Year-boundary behaviour

- `resetFoodBankIntake` writes `dailyCapUnits = FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `remainingUnits = dailyCap`, a fresh `resetYearIndex`/`resetDay`, and **carries forward** `donationStandingPoints` and `donations`. A new year therefore restores capacity without erasing donation history or laundering a held lot.
- `waste_collection_missed`, `waste_notice_fine` and `waste_inspection_duty` application markers are keyed by `yearIndex` (and `day`/`duty`), so a year rollover produces a fresh key rather than re-clearing prior state.
- Spill liability uses a non-year-scoped `wasteLiabilityPostedKey(spillId)` so a remainder carried past the rollover is neither re-charged nor lost.
- `disposalCompoundedMovementIds` retains a per-herd high-water key; `advanceDisposalCompounding` checks it before charging.
- No code path clears `inventory[].grade` / `quarantine` / `refusalReason` / `residueTestResult`, `herd.disease`, `treatments`, or `neighbours[].standing` at the year boundary.

## Gate outcome

**Pass** for persistence and year-boundary durability of the reachable state.

