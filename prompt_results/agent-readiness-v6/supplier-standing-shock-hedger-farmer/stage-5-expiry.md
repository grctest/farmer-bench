# Stage 5 - Expiry

Verdict: **Fully functional**.

Goal: a past shock no longer affects quotes and the supplier standing effect persists honestly.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Expiry | `supplyShockExpired` (`src/farmbench/engine/supply-shocks.ts:76`) and `expireSupplyShocks` (`:99`); `activeSupplyShocks` filters by clock | source-verified |
| Quote effect | both quote and order read only the active set (stage 2) | source-verified |
| Standing persistence | supplier standing lives in `state.reputation` (stage 1), independent of shock records | source-verified |
| Honest readout | quote shows only shock ids that actually apply via `supplyShockAffectsProduct` (`supply-shocks.ts:127`) | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - expiry is evaluated per read and on the shock system.
- Effective: pass - an expired record stops multiplying price and capping quantity.
- Observable: pass - applied ids are filtered, so stale records are not displayed.
- Settled/durable: pass - reputation record persists across the year boundary.
- Repeatable: pass - a later shock re-applies cleanly.

No findings at this stage.
