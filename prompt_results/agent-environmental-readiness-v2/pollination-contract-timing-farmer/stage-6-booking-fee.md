# Stage 6 - Booking-fee fallback

**Agent goal:** misalignment really collapses settlement to a booking fee.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | no tool; settlement branch |
| Registration / availability | `src/farmbench/engine/bees.ts:1649` |
| Handler | `settlementKind = fulfilled > 0 ? 'delivery' : 'booking'` |
| Engine mutation | `settlementCents = round(fee * colonyIds.length * 0.25)` when booking |
| Scheduler / Night caller | Night settlement |
| Persisted state / invariants | invariant re-derives from `settlementKind` and fee factor (`src/farmbench/engine/state/invariants-livestock.ts`) |
| Observation / alert | `settlementNote` explains the booking basis |
| Ledger / NAV | deposit already credited at acceptance; night payable is `settlement - deposit` = 0 |
| Source symbol | `src/farmbench/engine/apiary-booking-fee.ts:POLLINATION_BOOKING_FEE_SHARE`, `src/farmbench/engine/bees.ts:1663` |
| Evidence class | source-verified |

## Trace

`POLLINATION_BOOKING_FEE_SHARE` is `0.25`. With zero fulfilled colonies the settlement is a
quarter of `feeCentsPerHive * colonyIds.length` (charged per contracted hive, not per delivered
colony), kind `booking`, and `deliveryBasis`/`settlementNote` say why (no overlap, no live
delivered colony, or a bloom-spray breach). Because 25% was already posted at acceptance, the
night payable is zero for a booking. Misalignment therefore really costs the agent 75% of the
contracted value relative to a clean delivery.

## Stage gates

- Exposed: via settlement data.
- Reachable: yes whenever delivery fails.
- Executed: yes.
- Effective: yes, 25% versus 100%.
- Observable/recoverable: notes explain the basis.
- Settled/durable: invariant-checked.
- Repeatable/economical: per contract.

**Verdict: fully functional.**
