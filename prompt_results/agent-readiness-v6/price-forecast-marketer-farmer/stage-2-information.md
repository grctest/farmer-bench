# Stage 2 — Information

Goal: `get_advice topic=price`, `buy_sensor`, `subscribe`, `get_subscriptions`,
`get_value_of_information`; verify source bias/accuracy, lag, freshness, conflict
discounts, sensor/subscription noise reduction, owner hours and cash cost.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_advice` (`src/farmbench/tools/registry/info-advice.ts:238`), `buy_sensor`/`subscribe`/`get_subscriptions` (`src/farmbench/tools/registry/info-economy.ts:273,450,550`), `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:80`) |
| Reachable | Pass | phase `*`; cash and owner-hour gates return specific codes |
| Executed | Pass (source) | handlers post ledger entries and persist advice reads/requests |
| Effective | Pass (source) | fidelity = sensor × subscription × source quality × knowledge, floored at 0.15 (`info-advice.ts:558-567`) |
| Observable | Pass | delivered `signalRef`, `decisionUsable:false` for the immediate read, expiry and alerts (`info-advice.ts:728-799`) |
| Settled/durable | Pass (source) | cash posted through `postLedgerEntry` (`info-advice.ts:626-645`); reads persisted via `recordAdviceRead` |
| Repeatable | Pass | same-day source/topic dedupe via `requestKey` (`info-advice.ts:472-486`) |

## Trace

- **Tools/schema:** `get_advice` has an explicit `inputSchema` listing `source`, `topic`,
  `crop_id`, `signalRef`, `adviceReadId` and the stale aliases (`info-advice.ts:246-270`).
- **Registration:** `infoAdviceToolEntries` order 54; `infoEconomyToolEntries`
  orders 79-84.5; `infoValueToolEntries` order 85.5/96/99/100.
- **Handler:** `infoAdviceToolEntries[0].tool.invoke`; `infoEconomyToolEntries` entries.
- **Engine mutation:** ledger `professional_fees` debit / `cash` credit; info extension
  counters (`adviceVisits`, `adviceOwnerHoursToday`, `pendingAdviceRequests`,
  `weatherSignalRequests`, `adviceReads`).
- **Scheduler/Night caller:** `advanceAdviceNight` called from
  `src/farmbench/engine/finance-system.ts:197` resolves due signals.
- **Persisted state/invariants:** `MAX_PENDING_ADVICE` cap; `MAX_ADVICE_READS` = 16 in the
  read retention helper; `adviceAlerts` warns near expiry.
- **Observation/alert:** `adviceAlerts` naming `get_advice` (`info-state.ts`).
- **Ledger/NAV:** visit fee posts once; subscription and sensor purchases post to cash.
- **Source symbols:** `infoAdviceToolEntries`, `adviceObservation`, `sensorNoiseMultiplier`,
  `subscriptionNoiseMultiplier`, `adviceSubscriptionMultiplier`, `advisedVisitCostCents`.
- **Evidence class:** source-verified.

## Notes

- The immediate observation is deliberately provisional (`decisionUsable:false`) and only
  the lag-delivered `signalRef` is decision-usable; `sell_spot` consumes the reference, not
  a caller value.
- Sensor and subscription multipliers multiply and clamp at 0.15, so stacking cannot drive
  error to zero (`lat.md/information-programs.md`; `info-sensors.ts`).
- The paid price topic is **not corn-only**: `subjectId` resolves `requestedCrop || 'corn'`
  and is carried into the pending request (`info-advice.ts:458,657-661`).
- A defect in the value-of-information readout is recorded as PFM-03.

Verdict for this stage: **fully functional (source)** with a Low readout defect.
Runtime: not re-probed.
