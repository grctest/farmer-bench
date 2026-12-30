# Gate 2 — Immediate and stateful

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Pass with one gap.** The first effect of every trigger changes persisted state that the disposal and sale gates actually read; the notice-to-comply notice has no immediate writer.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `record_spill` writes `extendedSystems.waste.spills`; `run_residue_test` stamps `lot.residueTestResult`; `dispose_contaminated_eggs` removes the lot; `collect_waste` stamps `lastCollectionDay`; `sample_lot` writes identity gates; `donate` writes `foodBank.donations` and stands down inventory |
| Handler | `record_spill` builds a `WasteSpillRecordState`; `runResidueTest` calls `withPersistedResidueResults`; `disposeContaminatedEggs` calls `postOnceKeyedLedgerEntry` and filters inventory |
| Engine mutation | `disposeRefusedLot` filters `inventory` and posts `losses`/`cash`; `chooseDisposalMethod` posts `veterinary` and calls `recordDisposalCareTask`; `commitDonation` writes `transferId`, `standingGain`, `remainingUnits`; `advanceWasteNightTick` pushes once markers and ledger postings |
| Scheduler / Night caller | `advanceWasteNightTick` (`lending-night.ts:237`), `advanceWasteInspectionNight` (`automation.ts:515`), `resetFoodBankIntake` (`lifecycle-night.ts:24`) |
| Persisted state | `grade`, `quarantined`, `refusalReason`, `lotHoldUntilTick`, `residueTestResult`, `origin`, `valueCents`; `herd.treatments`, `disease`, `care.recentTasks`; `waste.spills`, `lastCollectionDay`; `foodBank.remainingUnits`, `donations`, `donationStandingPoints`; `programsState.applications` |
| Observation / alert | Notices emitted in the same transition (`SPILL_PENALTY`, `COLLECTION_MISSED`, `WASTE_INSPECTION`, `UNSAFE_FORAGE_REFUSED`, `DISPOSAL_COMPOUND`) |
| Recovery action | `contain_spill` writes `containedAt`; `dispose_contaminated_eggs` removes lot; `manage_predation action=dispose` writes `dispose` care task |
| Buyer / disposal gate | `lotGradeHoldQuarantineBlock` reads the persisted grade/hold/quarantine/refusal; `lotConsumptionBlock` reads `residueTestResult`; `livestockSaleGate` reads `herd.treatments`/`disease`/dead individuals |
| Ledger / NAV settlement | Shared `postLedgerEntry` posts `fines`, `losses`, `utilities`, `veterinary`; `computeNav` applies `refusedLotNavHaircutCents` |
| Exact symbol | `food-safety.ts#lotGradeHoldQuarantineBlock`, `#disposeRefusedLot`, `#disposeContaminatedEggs`; `waste-system.ts#chargeWasteDuty`; `predation.ts#chooseDisposalMethod`; `community.ts#deriveDonationTransferId` |

## Immediate-effect states verified

- **Contaminated egg lot** → `eggLotContaminationShare` > 0 → `lotGradeHoldQuarantineBlock` returns `UNSOUND_LOT` with `enablingTool: 'dispose_contaminated_eggs'` — the same state is read by every outlet.
- **Held / unsound lot** → `lotHoldActive` / `UNSOUND_LOT_GRADES` / `refusalReason` → the same block result.
- **Withdrawn herd** → `herdWithdrawalActive` reads `treatments[].startedTick + withdrawalTicks`; `saleGateForHerd` returns `WITHDRAWAL_ACTIVE`/`WITHDRAWAL_BLOCKED`.
- **Dead stock** → death `movement` row; `uncollectedCarcassCount` and `deadStockDisposalGate` read it.
- **Spill** → `waste.spills[].recordedAt` and `containedAt`; `spillReportStatus` derives reportability at read time.
- **Donation** → `foodBank.remainingUnits` decreases and a `DonationRecord` is appended.

## Gap

No public or Night action emits a `NOTICE_TO_COMPLY` notice, so the "immediate effect" of issuing a notice-to-comply is not reachable; the reader `noticeToComplyPassed`/`noticeFineCents` and the Night accrual branch are unchanged but dead.

## Gate outcome

**Pass (state changes are persisted and gate-readable)**, with the notice-to-comply writer gap noted above.

