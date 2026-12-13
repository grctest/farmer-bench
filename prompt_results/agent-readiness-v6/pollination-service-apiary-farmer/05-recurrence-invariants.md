# Stage 5 - Recurrence and invariants

Do contracts stay valid across ticks and the year boundary, with no double credit?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Invariant - ids | `assertApiaryContracts` requires non-empty unique contract ids (`invariants-livestock.ts:553`) | source-verified | pass |
| Invariant - windows | `yearIndex >= 0`, `1 <= startDay <= endDay <= 365`, `acceptedDay < startDay` in the same year, `acceptedYearIndex <= yearIndex` | source-verified | pass |
| Invariant - colonies | accepted contracts name live colonies; settled contracts may keep departed ids; colony ids unique inside a contract | source-verified | pass |
| Invariant - status | accepted contracts carry no settlement data; settled contracts must have safe integer `fulfilledColonies <= colonyIds.length` and a settlement equal to the booking or delivery formula | source-verified | pass |
| Invariant - overlap | accepted contracts in the same year may not overlap days with a shared colony; non-overlapping contracts are allowed (the "one per year" phrase is enforced only for a stale re-accept, not globally) | source-verified | pass |
| Recurrence - next year | offers move to `yearIndex + 1` after the current year's window, and skip a year already holding a contract (`pollinationOffers`) | source-verified | pass |
| Recurrence - once | deposit, refund and settlement are each once-keyed (`pollinationDepositOnceKey`, `pollinationDepositRefundOnceKey`, `pollinationSettlementOnceKey`); a replayed Night cannot pay twice | source-verified | pass |
| Year boundary | settlement runs on `day >= endDay` at Night in the contract year; the contract keeps its year/index and settled history across the boundary | source-verified | pass |
| Colony loss reconcile | winter loss/disposal cancels accepted contracts, releases seams, refunds once, emits `APIARY_CONTRACT_CANCELLED` | source-verified | pass |
| Observable | `inspect_contracts`, `settlementDueDay`, `bloomOverlapDays`, `settlementKind`, `deliveryBasis` | source-verified | pass |
| Durable | contracts persist on `state.apiaryContracts`; settlement markers persist | source-verified | pass |

## Trace

- Invariant: `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`.
- Night settlement: `src/farmbench/engine/bees.ts#createApiarySystem`.
- Once keys: `src/farmbench/engine/apiary-booking-fee.ts`.
- Offer recurrence: `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`.
- Persisted state: `apiaryContracts`, `apiarySeams`, ledger markers.

## Notes

- The overlap invariant is the real double-credit guard: the same colony cannot be
  rented twice in overlapping windows, while different colonies/fields can hold
  parallel contracts.
- A settled contract is history and is not re-settled because the settlement
  once-key is retained in the ledger.
