# Gate 5 — Persistent

**Verdict: Functional (source-verified).** Residual grade, holds, withdrawal, contamination, wear/replacement history, perennial yield history and liability markers are persisted state read by the new-year paths. Nothing at the crop-year boundary clears them.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `advance_phase` / `advance_one_day` (clock advance); `get_observation`, `get_nav_breakdown`, `get_food_safety_status`, `get_machinery_status`, `get_storage_status`, `get_work_order_resume` |
| Registration/availability predicate | All read tools phase `*` or available M/A/E; clock tools registered in `clock.ts` |
| Handler | `clock.ts#advancePhase`; observation/read handlers |
| Engine mutation | `advancePhase` increments `ticks` and `day`, and on day 365 rolls to `YearIndex+1, day 1`; no other clearing |
| Scheduler/Night caller | `engine/tick.ts` advances systems, `scheduler/index.ts` maintain paused orders across years using absolute days; `carryOverFieldMarkers` reads `fieldHistory`; `inventory` aging uses absolute stored dates |
| Persisted state | `herd.treatments` (never pruned), `herd.clinicalSick`; `inventory[].grade`, `moisturePct`, `residueTestResult`, `dryingFeePaidCents`, `storageQuality`; `machinery.machines[].condition`, `engineHours`, `fullConditionValueCents`, `readyTick`; `fields[].fieldHistory`; `perennialBlock.yieldHistory`; `extendedSystems.sprayerHygiene`; `extendedSystems.waste` / `programsState` liability markers |
| Observation/alert | `buildObservation` carry-over alerts (`carryOverFieldMarkers`), environmental quality block, `get_nav_breakdown` |
| Recovery action | Recovery remains available after rollover; no free year reset; `manage_sprayer clean`, `repair_machine`, `manage_storage dry`, `plant_field`, `remove_perennial_block` all still operate |
| Buyer/disposal gate | `settledLotPriceCents` uses `effectiveGradeForLot` on persisted lot fields; `livestockSaleGate` uses persisted `treatments` and tick clock; `machineSaleQuoteCents` uses persisted condition/hours |
| Ledger/NAV settlement | `computeNav` and `environmentalQualityBreakdown` read the same persisted state in the new year; `stateHash` re-derived canonically; once keys remain consumed |
| Exact source symbol(s) | `core/clock.ts#advancePhase`; `carry-over.ts#carryOverFieldMarkers`, `#pausedDays` (absolute run-day); `field-history.ts#hasUnharvestedHistoryMarker`; `livestock-health.ts#withdrawalTicksRemaining` (absolute ticks); `scoring.ts#computeNav`; `facade.ts#stateHash` |
| Evidence class | `source-verified` |

## Year-boundary assertions

1. **Withdrawal and treatments:** `treatments` are stored on the herd and never removed at rollover. `herdWithdrawalActive` and `withdrawalTicksRemaining` compare `startedTick + withdrawalTicks > currentTick`, where `currentTick` is monotonically increasing across years.
2. **Residual grade/moisture:** `advancePhase` does not touch inventory. `effectiveGradeForLot` reads `grade`, `moisturePct`, `wetHoldingHours`, `grainTemperatureC`, `donRiskPct`, `refusalReason` directly; they persist.
3. **Residue test and hold:** `residueTestResult` and `residueTestRetests` live on the lot and persist; `environmentalQualityBreakdown` reads them each call; no clearing branch exists in `advancePhase`.
4. **Sprayer residue/contamination:** `extendedSystems.sprayerHygiene` persists; `assertSprayerHygieneState` validates it across saves; `drainSprayerForLayUp` only clears via the paid lay-up pass, not a silent boundary reset.
5. **Machine wear/repair history:** condition, engine hours, `fullConditionValueCents`, `readyTick`, `repairVendor`, `partsStatus` and `repairResumeWorkOrderIds` persist; `applyMachineWear` accumulates.
6. **Perennial yield history:** `yieldHistory` is retained (bounded) and read by `perennialBlockFactor`; `lastPerennialRemovalYearIndex` persists.
7. **Liability markers:** waste/duty stamps in `programsState.applications`/`funds`, disposal care tasks and death movements persist; no year-boundary clearing.
8. **No duplicate settlement:** once keys inside `ledger.postings` persist, and `snapshot-storage.ts#writeSnapshotImpl` stores canonical JSON with a content hash; same state hashes to the same snapshot.

## Caveats

- `yieldHistory` and `fieldHistory` are bounded arrays; very old entries can roll off by design. That is a bounded history cap, not a year-boundary reset.
- No runtime 730-day replay was executed; the statements are read from the code paths above.
