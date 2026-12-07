# Stages 5-6: Queue and Yield/welfare

## Stage 5 — Queue

Design intent: the queue read must be live and state-backed, and queue depth must change when a load is sent.

| Field | Trace |
|---|---|
| Public tool/action & schema | `get_processor_queue` (tools/registry/markets.ts:1938). |
| Registration / availability | Always registered, read-only. |
| Handler | `manageProcessorQueue` (tools/livestock/registry-livestock-depth.ts:97-137). |
| Engine mutation | None. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Reads `state.livestock` and `processorCapacityForState` (usage for **today**). |
| Observation/alert | Returns plan and `remainingToday`. |
| Ledger/NAV settlement | n/a |
| Source symbol | tools/livestock/registry-livestock-depth.ts:97 |
| Evidence class | source-verified |

Result: queue depth changes when a load is sent because `processorDeliveryUsage` for today is incremented (markets.ts:1815). However the read only plans **today** and does not show future pickup-day bookings held in `processorSlotLedger` (F42-4).

## Stage 6 — Yield and welfare

Design intent: dressing yield and welfare multipliers must change the dressed value that becomes the receivable.

| Field | Trace |
|---|---|
| Public tool/action & schema | `send_to_processing` data fields `payoutCents`, `basePayoutCents`, `welfareMultiplier`, `transportPayoutMultiplier`, `carcassGrade`, `gradeMultiplier`, `processorStandingPriceMultiplier`. |
| Registration / availability | As stage 2. |
| Handler | tools/registry/markets.ts:1572-1727. Dressing shares: feedlot 0.62 (:1577), swine 0.74 (:1584), broiler 0.72 (:1591). Grade via `gradeMultiplier(carcassGrade)` (:1579, :1584, :1592). Transport/welfare via `processorTransportSettlement` (:1692) and `welfareAdjustedBaseCents = payoutPerHead * effectiveHead * payoutMultiplier` (:1712-1716), then processor standing (:1717-1719) and a bounded late-sale haircut (:1722-1727). |
| Engine mutation | `removeHeadAndValue` removes exactly the head/value sold; the receivable is the settled payout. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | `removeHeadAndValue` throws unless removed + remaining value reconciles ([[lat.md/scoring]] describes this). |
| Observation/alert | All multipliers are returned in the result data. |
| Ledger/NAV settlement | Receivable debit equals the reported `payoutCents`. |
| Source symbol | tools/registry/markets.ts:1572-1727 |
| Evidence class | source-verified |

Result: dressing yield and welfare multipliers do change the receivable. The dressing shares are inline literals (F42-3), and the reported `welfareMultiplier` field is actually the acceptance welfare/weight multiplier, not the multiplier used for payout (F42-5).
