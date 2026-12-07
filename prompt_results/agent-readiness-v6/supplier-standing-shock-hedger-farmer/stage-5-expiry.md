# Stage 5 - Expiry

A past shock must stop taxing quotes and supplier standing must persist honestly.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | Quote reports active shock ids and multipliers; `get_reputation` reports supplier standing. | source-verified |
| Reachable | Pass | Expiry is automatic on the markets tick. | source-verified |
| Executed | Pass | `supplyShockExpired` compares absolute dates (`supply-shocks.ts:76-85`); `expireSupplyShocks` marks records expired (`:99-108`). | source-verified |
| Effective | Pass | `activeSupplyShocks` excludes expired records (`:87-96`); input quote/order consume only the active list (`input-market.ts:727-730`, `market-input-quote.ts` uses active shocks). | source-verified |
| Observable/recoverable | Pass | `SUPPLY_SHOCK_EXPIRED` notice (`supply-shocks.ts:640-651`); quote `shockIds` shrinks. | source-verified |
| Settled/durable | Pass | Records stay in state with `status: 'expired'`; supplier standing is a separate persisted graph. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: input quote and `get_reputation`.
- Registration/availability: markets tick system (`supply-shocks.ts:351-374`).
- Handler: `advanceSupplyShocks` (`:278`).
- Engine mutation: status change to `expired` (`:99-108`, `:282-286`).
- Scheduler/Night caller: markets tick (`:359-373`).
- Persisted state/invariants: `state.supplyShocks.records`; `lastUpdateYearIndex`.
- Observation/alert: expiry notice.
- Ledger/NAV: no direct ledger effect.
- Source symbol: `src/farmbench/engine/supply-shocks.ts#supplyShockExpired`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** Expired shocks stop affecting quotes because callers pass the active set. Runtime not re-probed.
