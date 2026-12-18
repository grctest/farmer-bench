# Stage 5 — Expiry

**Claim under test:** a past shock no longer affects quotes and the supplier standing effect persists honestly.

**Verdict: Fully functional.** All seven gates pass in current source.

## Evidence matrix

| Gate | Evidence (current symbol) | Class |
|---|---|---|
| Exposed | `get_supply_shocks` returns `expired` records separately from `active`; `get_input_market` returns only `activeShocks` | source-verified |
| Reachable | `supplyShockExpired` compares record expiry to the current clock; `activeSupplyShocks` filters by `status === 'active' && !expired` | source-verified |
| Executed | `expireSupplyShocks` marks past-due active records `expired` on each advance; annual roll keyed by `lastUpdateYearIndex` | source-verified |
| Effective | Quote/order call `activeSupplyShocks` before `supplyShockPriceMultiplier`/`supplyShockRationingPct`/`supplyShockSubstitutes`, so expired records contribute nothing | source-verified |
| Observable/recoverable | `SUPPLY_SHOCK_EXPIRED` notice once per record id; `supplyShockReadContext.expired` discloses ended records | source-verified |
| Settled/durable | Standing persists in `state.reputation.counterparties` independent of shock status; `SUPPLY_SHOCK_ORDER_RATIONED` refunds and hold markers persist in `programsState.applications` | source-verified |
| Repeatable/economical | `lastUpdateYearIndex` stops a second annual roll in the same year; unique notice ids stop duplicate start/end notices; `recordSupplierReinstatement` is idempotent | source-verified |

## Complete end-to-end trace

**Public tool / action + schema.** Same as stages 2–4: `get_supply_shocks` (order 118, phase `*`, readOnly), `get_input_market` (order 74, phase `*`, readOnly), `order_input` (order 51, phase `M/A/E`), `clear_supplier_hold` (order 21.96, phase `M/A/E`).

**Handler.**
- `get_supply_shocks.invoke` → `supplyShockReadContext(records, clock, category, productId)`, which returns `active = activeSupplyShocks(...)`, `expired = records.filter(status === 'expired')`, and category-scoped `rationingPct`/`priceMultiplier` computed from `active` only.
- `get_input_market.invoke` → `activeSupplyShocks(...)` before `inputMarketQuote`, so quotes exclude expired records.
- `order_input.invoke` → `placeInputOrder`, which recomputes `activeSupplyShocks` from current `state.clock` before pricing/rationing.

**Engine mutation.**
- `engine/supply-shocks.ts#supplyShockExpired(record, clock)` — expired when `clock.yearIndex > expiresYearIndex` or same year and `clock.day >= expiresDay`.
- `#activeSupplyShocks(records, clock)` — only `status === 'active'` and not expired.
- `#expireSupplyShocks(records, clock)` — maps just-passed active records to `{...record, status:'expired'}`.
- `#advanceSupplyShocks(input)` — computes `expired`, rolls new definitions only when `state.supplyShocks?.lastUpdateYearIndex !== clock.yearIndex`, revalidates exposure when anything started/expired, appends notices, and writes `lastUpdateYearIndex/lastUpdateDay`.
- `#appendShockNotices` — once-keyed `NOTICE-SHOCK-START-<id>` / `NOTICE-SHOCK-EXPIRED-<id>`.
- `#revalidateSupplyShockExposure` — on a newly started rationing shock, reduces scheduled quantities, refunds prepaid cash via `postLedgerEntry`, and emits `SUPPLY_SHOCK_ORDER_RATIONED`.

**Scheduler / Night caller.** `createSupplyShockSystem.run` calls `advanceSupplyShocks` with `context.completedClock` each tick. It is wired by `engine/systems.ts#catalogSystemOptions` and assembled into `createStandardSystems`; `runner/dispatcher.ts#createSession` builds that system list, so tick-driven expiry is live for provider sessions.

**Persisted state / invariants.** `supplyShocks.records` with `status: 'active' | 'expired'`, validated by `assertSupplyShockRecord` (rejects an `active` record whose expiry precedes the state clock). Standing in `reputation.counterparties` is validated by `assertReputation`; both survive save/load. Hold/reinstatement markers in `programsState.applications` are prefix-scoped and independent of shock records.

**Observation / alert.** `SUPPLY_SHOCK_STARTED` / `SUPPLY_SHOCK_EXPIRED` notices (one per id), `supplyShockReadContext.expired`, and `get_input_market.activeShocks`. The supplier-standing score/multiplier is re-published by the quote handler on every read regardless of shock status — no expiry ever resets or re-rolls it.

**Ledger / NAV settlement.** Expiry itself posts no ledger entry (it only changes quote inputs). The shock-start revalidation refund posts `cash` debit / `prepaid_expenses` credit once per adjusted order. Standing changes post through the original order/cancel ledger paths, not at expiry. `computeNav` reads the shared ledger/inventory state, so an expired shock cannot leave a lingering NAV debit.

**Exact source symbols.** `engine/supply-shocks.ts#supplyShockExpired`, `#activeSupplyShocks`, `#expireSupplyShocks`, `#advanceSupplyShocks`, `#appendShockNotices`, `#revalidateSupplyShockExposure`, `#createSupplyShockSystem`; `engine/market-rhythm.ts#supplyShockReadContext`; `engine/reputation.ts#getInputSupplierReputationScore`; `engine/input-supplier-standing.ts#withSupplierSettlementStanding`; `engine/credit.ts#supplierHoldOnRecord`; `engine/lender.ts#recordSupplierReinstatement`; `engine/scoring.ts#computeNav`.

**Evidence class:** source-verified.
