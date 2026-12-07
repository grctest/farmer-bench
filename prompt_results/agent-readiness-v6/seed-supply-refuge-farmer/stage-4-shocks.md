# Stage 4 — Shocks

Trace supplier price shocks, strikes, rationing, alternate/substitute behaviour,
revised ETAs, and retry without duplicate orders.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Shock notices and shock-adjusted order results |
| Reachable | Pass (source) | `catalogSystemOptions` always creates the supply-shock system (`systems.ts:95-112`) |
| Executed | Pass (source) | `advanceSupplyShocks` runs in `createSupplyShockSystem` (`supply-shocks.ts:351`) |
| Effective | Pass (source) | `placeInputOrder` reads active shocks for rationing and price (`input-market.ts:727-758`) |
| Observable/recoverable | Pass (source) | `SUPPLY_SHOCK_STARTED/EXPIRED`, `SUPPLY_SHOCK_ORDER_RATIONED`, `FUEL_RATIONED`, `INPUT_ETA_REVISED` |
| Settled/durable | Pass (source) | Rationed deliveries are reduced and refunded (`supply-shocks.ts:465-490`) |
| Repeatable/economical | Not re-probed | Distribution over a season not measured |

## Trace

- **Tool/schema.** Order-time effects surfaced in `order_input` data
  (`rationingPct`, `substituteUsed`, `priceMultiplier`, `priceShockApplied`).
- **Registration/availability.** `catalogSystemOptions` → `createSupplyShockSystem`
  (`systems.ts:108`); `standardSystemNames` includes `supplyShocks` when the
  option is present (`systems.ts:156`).
- **Handler.** `placeInputOrder`: seeded strike draw (`input-market.ts:706`),
  active-shock rationing (727-739), shock price multiplier (751), seeded price
  shock (779-795).
- **Engine mutation.** Shock rollover and expiry in `advanceSupplyShocks`
  (`supply-shocks.ts:278`); order revalidation refunds rationed prepaid amounts
  (`revalidateSupplyShockExposure`, `supply-shocks.ts:391`).
- **Scheduler/Night caller.** Supply-shock tick system in the standard set.
- **Persisted state/invariants.** `state.supplyShocks.records`, `lastUpdateYearIndex`.
- **Observation/alert.** `activeRationingShock` names the shock in the ETA notice
  (`supply-shocks.ts:160`; `inputs.ts:444`).
- **Ledger/NAV.** Refund posts cash debit / prepaid credit (`supply-shocks.ts:475`).
- **Source symbols.** `createSupplyShockSystem`, `supplyShockPriceMultiplier`,
  `rationedSupplyQuantity`, `activeRationingShock`.
- **Evidence class.** source-verified.

## Notes

Strikes are drawn per (seed, day, year, supplier) so retries on the same day give
the same result and cannot be re-rolled into a fill. Duplicate orders are
prevented by distinct `PO-<n>` ids, not by an idempotency key on the request.
`catalogSystemOptions` currently ignores `runConfig` and hard-codes
`shocksEnabled = true` (`systems.ts:95`) — this keeps shocks live but means the
documented "realism_v1 or positive multiplier" enablement is no longer the
actual predicate (see Low finding L-64-1). Stage verdict: **implemented, runtime
not re-probed.**
