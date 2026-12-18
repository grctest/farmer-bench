# Gate 5 - Persistent

**Verdict: Fully functional.** Unsound grades, holds, waste markers, claim keys, standing and liabilities are persisted state, keyed so they survive ticks, phases, snapshots and the 365-day rollover.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | All tools in gate 1; persistence is proven by the state fields they write. |
| Registration/availability predicate | Not applicable; persistence is a state property. |
| Handler | Writers listed in gate 2. |
| Engine mutation | Writers omit absent optional keys and never clear a hold on a phase change. `advancePhase` (`src/farmbench/engine/clock.ts`) only rolls `day`/`yearIndex`; it clears no domain state. |
| Scheduler/Night caller | No Night pass clears unsound grades, holds, waste markers or claim keys. `resetFoodBankIntake` explicitly preserves `donations` and `donationStandingPoints` while restoring `remainingUnits`. |
| Persisted state | `lot.grade`, `lot.quarantined`, `lot.hazardAssay`, `lot.lotHoldUntilTick`, `lot.residueTestResult`, `lot.refusalReason`; herd `disease`, `treatments`, `movements`, `care.recentTasks`; `programsState.applications` and `.funds`; `extendedSystems.waste`, `.pollutionRider`, `.foodBank`, `.disposalCompoundedMovementIds`, `.processorSlotLedger`; neighbours standing; ledger. |
| Observation/alert | After rollover the same fields drive the same reads: `get_food_safety_status`, `get_waste_status`, `get_spill_status`, `predationAlerts`, `namedDeadlines`, `computeNav`. |
| Recovery action | Only the lawful cure clears each stamp: containment, disposal task, contaminated-egg disposal, finished-good disposal, withdrawal expiry, insurance settlement key. |
| Buyer/disposal gate | `lotConsumptionBlock`, `livestockSaleGate`, `processorDeliveryAcceptance`, `insuranceOutletLotDecision`, `collateralOutletLotDecision` read the persisted fields, not a day-scoped cache. |
| Ledger/NAV settlement | Once keys embed the year/day/phase or the absolute ordinal, so a new year can post a new lawful obligation but cannot re-post an old one (see gate 9). |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`, `src/farmbench/engine/community.ts#resetFoodBankIntake`, `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`, `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`. |
| Evidence class | source-verified; committed-artifact for `lat.md/invariants.md` and `lat.md/provenance-integrity.md`; no runtime-probed claim. |

## Persistence evidence

- **Across ticks/phases:** holds are tick-based (`lotHoldUntilTick > clock.ticks`), so they survive every phase advance until the clock passes them. Waste stamps are keyed by year/day/phase and are never removed. Claim keys live in `programsState.funds` and are only ever added.
- **Across snapshots/replay:** `src/farmbench/engine/facade.ts#stateHash` is `canonicalHash(state)`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` serializes canonically, stores `state_hash`, and reuses the existing row for the same `(runId, tick, hash)` so a retry does not duplicate. `src/farmbench/persistence/persisted-json.ts#parsePersistedState` re-validates the shape on read and rejects a hash mismatch (`PersistedDataError`).
- **Across the year boundary (730-day claim):** no code path clears `lot.grade`, `lot.quarantined`, `lot.lotHoldUntilTick`, herd treatments, waste spills, `pollutionRider`, standing or `accounts_payable` when `yearIndex` increments. Year-scoped keys (`waste_notice_fine:<year>:<day>`, `settlement:uncovered:<source>:<year>`, `pp_claim:<policy>:<event>:<year>`, `noncrop_settled:*:<year>`) simply stop matching the new year, which is the intended "once per year" semantics, not a silent clearing of the underlying state.
- **Food bank:** `resetFoodBankIntake` preserves `donations` and `donationStandingPoints`; only `remainingUnits` and the reset stamp change, so a held lot cannot be laundered by a capacity reset and donation history survives.

## Gaps

None found at this gate. Residual risk: without a runtime 730-day replay this is a source-derived claim, not a runtime-probed one.
