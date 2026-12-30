# Gate 6 — Observable and actionable

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Partial.** `buildObservation` and the food-safety / waste reads disclose cause, ids, deadline and enabling tools for the main states. Dead-stock forecasting is only exposed for herds with a persisted `predation` seam, and no observation surfaces the notice-to-comply clock because it is unreachable.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `get_food_safety_status` (`w3-read-tools.ts:404`), `get_waste_status` (`operations.ts:79`), `get_spill_status` (`operations.ts:201`), `get_species_status` (`species-husbandry.ts:81`), `get_community` (`community.ts:...`), `get_apiary_quality` |
| Engine mutation | read-only projections (no mutation) |
| Scheduler / Night caller | `predationAlerts(state)` and notices are projected by `buildObservation` every round |
| Persisted state | read from the same seams (see gate 5) |
| Observation / alert | Alerts list: `COLLECTION_MISSED` (`collect_waste`), `SPILL_PENALTY` (`contain_spill`), `NOTICE_FINE` (`get_waste_status`), `WASTE_INSPECTION` (`get_waste_status`), `DEAD_STOCK_OVERDUE` (`manage_predation`), `APIARY_TAINT_READOUT` (`get_food_safety_status`), `APIARY_HOLD_COUNTDOWN` (`get_apiary_quality`), `FORAGE_FEED_BLOCK` (`manage_livestock`) |
| Recovery action | Each notice carries an `enablingTool`; `noticeEnablingTool` resolves legacy aliases via `ENABLING_TOOL_NAME_ALIASES` |
| Buyer / disposal gate | n/a (observation gate) |
| Ledger / NAV settlement | n/a |
| Exact symbol | `observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool`; `predation.ts#predationAlerts`, `#deadStockDisposalGate`, `#deadStockOverdueNoticeId`; `waste-system.ts#wasteInspectionOutcome`; `w3-read-tools.ts#get_food_safety_status` |

## Disclosures verified

- **Held/unsound lot**: `get_food_safety_status` reports per-lot `traceable`, `holdActive`, `holdUntilTick`, and `saleBlock` derived from `finishedGoodSaleBlock`; `get_inventory` surfaces lot `residueTest` and `refusalReason`.
- **Withdrawal**: `get_food_safety_status` reports per-herd `withdrawal.active`, `ticksRemaining`, `blockingTreatmentId`; `herdWithdrawalClocks` powers the herd detail view.
- **Dead stock**: `predationAlerts` returns `uncollectedCarcasses`, `deadlineHours`, `oldestAgeHours`, and `requires: 'manage_predation action=dispose'` with notice id `dead_stock_overdue:<herd>:<year>:<day>`.
- **Spill**: `SPILL_PENALTY` notice names the spill id, accrual, posted total, threshold and the 50,000c per-tick cap; `get_spill_status` reports `reportStatus`.
- **Collection miss**: `COLLECTION_MISSED` notice names the last pickup and due day; `get_waste_status.nightSweep` gives `due` and enabling tool.
- **Insurance**: `get_non_crop_insurance` exposes `currentDay`, `lossDay`, `reportedDay`, `claimCount`; the claim refusal payload names `noticeDays`, `annualCapCents`, `annualPaidCents`, `policyActive`.

## Gaps

1. **Dead stock without a predation seam.** `predationAlerts` iterates `herd.predation` (registered via `manage_predation action=register`); a herd that only has a stale death movement (no predation seam) is not disclosed there. `advanceWasteNightTick`'s dead-stock inspection may still charge it at the hardcoded 0.5 deadline. The observation path therefore under-reports an existing liability.
2. **Notice-to-comply** has no producer, so its notice and the `NOTICE_FINE` enabling tool never appear in a normal run.
3. **Waste inspection notice** carries the standing hit only as message text, not as a structured field or state change.

## Gate outcome

**Partial** — actionable for the main states; dead-stock disclosure depends on the predation seam; notice-to-comply is unobservable because unreachable.

