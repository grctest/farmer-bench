# Stage 7 — Observation and alerts

**Verdict: Fully functional.** All claims source-verified; runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| Exposed | Pass | `get_value_added_status` (`tools/registry/value-added-processing.ts:179-305`), phase `*`, `readOnly: true`. `get_observation`/`buildObservation` in `engine/observe.ts`. |
| Discloses capacity | Pass | Per-line `capacityKgPerDay` and `usedTodayKg` from `processedTodayKgByLine` (`:222-229`); `profiles: PROCESSING_LINES` (`:241`). |
| Discloses batches, age, shelf life | Pass | `batchReadout` computes `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct` (`:190-209`); `finishedLots` adds `shelfLifeRemainingDays`, `spoilageSharePct`, `batchId` (`:242-300`). |
| Discloses engine price/next tools | Pass | `salePriceCentsPerKg` and `expectedRevenueCents` from `finishedGoodPriceCentsPerKg` (`:245-267`); spoiled lots carry `enablingTool: dispose_expired_finished_good`, flowers carry `process_value_added_batch`; `process_value_added_batch` result adds `redirect: ['sell_direct']` for `freezing` (`tools:155-158`). |
| Spoilage alerts | Pass | `engine/observe-alerts.ts#valueAddedAlerts` (`:2229-2299`): spoiled-batch alert `enablingTool: get_value_added_status`; pending-expiry alerts `enablingTool: sell_direct`, with `deadlineDay`/`deadlineYearIndex`, severity high at ≤2 days. |
| Alert wired into observation | Pass | `engine/observe-views.ts:5074` spreads `...valueAddedAlerts(state)`; `observe.ts#buildObservation` composes the observation views. |
| Notice/deadline integrity | Pass | `engine/enabling-tool-integrity.ts#validateRegisteredToolReference` checks enabling-tool names against provider-visible registry names; `sell_direct`, `dispose_expired_finished_good`, `get_value_added_status` are registered. |
| No hidden state | Pass | All readouts derive from `extendedSystems.valueAdded`, `inventory`, `structures`, `clock` — no caller-supplied quantity/price is trusted. |

## Complete trace

- **Public tool/action and schema**: `get_value_added_status` (no required args), `get_observation`.
- **Registration/availability**: one `field_work` read entry, phase `*`, agent-admitted.
- **Handler**: pure projection over state at `tools/registry/value-added-processing.ts:187-303`.
- **Engine mutation**: none.
- **Scheduler/Night caller**: Night writes the expiry/expired notices that observation surfaces (`advanceProcessingNight:1279-1303`).
- **Persisted state/invariants**: `valueAdded.lines/batches`, `inventory`, `notices`, `scheduled`; read-only.
- **Observation/alert**: this stage *is* the observation surface.
- **Ledger/NAV settlement**: `expectedRevenueCents` uses register price × quantity but posts nothing; `resaleSettlement = auctionSettlement(resaleValueCents)` is a disclosed quote, not a posting.
- **Evidence class**: source-verified.

No open finding at this stage.
