# Stage 2 — Order placement

This is the named suspect seam. `place_limit_order` is genuinely exposed and does mutate state, but the only mutation is appending a dated notice to the generic `scheduled` queue using the **caller's own price**. It returns `fillSimulated:false` and `cashEffectCents:0`, and no cash, inventory, receivable, NAV or buyer-standing state changes. For the persona, placing an order is therefore an intent-recording no-op.

## What works

- The handler is reachable through `invokeTool` (`src/farmbench/runner/dispatcher.ts:803,881`) in phases M/A/E and returns `OK` with a deterministic id `SCHED-${state.scheduled.length+1}` (`src/farmbench/tools/registry/markets.ts:769-786`). [[lat.md/tool-domains#Tool domains#Registry groups]]
- It does write real (if inert) state: `state.scheduled` gains an item with `kind:'limit_order'`, `dueDay` from `expiresDay` and `amountCents` from `priceCents` (`markets.ts:771-778`; shape at `src/farmbench/engine/state/record-state.ts:44-57`). The handler is honest about this in its own description (`:767-768`).
- The behavior is explicitly pinned by a test: `tests/unit/tools/wave-c-integrity.test.ts:82-97` asserts `fillSimulated === false`, `cashEffectCents === 0` and unchanged `finance.cashCents`. The tool is also covered by inventory, dry-run and dispatcher payload tests (`tests/unit/tools/registry-inventory.test.ts:285`, `tests/unit/runner/dry-run-safety.test.ts:10`, `tests/unit/runner/dispatcher-payload.test.ts:21,31`). [[lat.md/validity-evidence#Validity evidence#Capabilities and disclosure]]

## What is broken or missing for an AI agent

- **Notice-only result (F-01).** The return payload at `markets.ts:777-786` contains no `lotId`, `fillPriceCents`, `ledgerEntry`, `buyerStanding` or `enablingTool`: an agent cannot convert the notice into any real sale, and there is no follow-up tool for "fill my resting order."
- **Caller price is accepted verbatim (F-07).** `amountCents: numberArg(input,'priceCents',0)` (`markets.ts:775`) is taken from the caller with no comparison to `marketPrice(state.market, crop)` (`engine/markets.ts:325-327`) or `counterpartySalePriceCents` (`engine/market-system.ts:819-833`). A bogus price is stored as if it were a quote, but never validated or used.
- **Dead queue.** Every live consumer of `state.scheduled` filters on another kind: `input_delivery` (`engine/input-market.ts:878-884`), `prevented_planting` (`engine/insurance-engine.ts:273-279`), `coop_capital_call` (`engine/coop-system.ts:49-55`), `credit_disbursement` (`engine/finance.ts:420-426`), `collection` (`engine/marketing-contracts.ts:86-93`). `assertScheduledItems` skips unknown kinds (`engine/state/invariants-extra.ts:613-616`), and even supply-shock rebuilding preserves unknown kinds untouched (`engine/supply-shocks.ts:383-391`). A limit notice therefore persists for the season without ever expiring, filling or being removed.
- **No stop orders.** No `stop_order`, `stopOrder`, `stop_loss`, `triggerPrice` or `fillPrice` symbol exists anywhere in `src/`; the only "stop" reference is a comment saying the fill engine is parked (`engine/marketing-contracts.ts:953-958`). The persona's stop-order leg is not merely broken — it is unimplemented.

## How to fix

- Either implement a fill path (Stage 3 fix) or remove `place_limit_order` from the provider-visible registry and rename it to an explicit advisory such as `note_price_target`, so agents are not invited to build a strategy around a dead tool.
- If implementing: derive `amountCents` from `counterpartySalePriceCents(state,...,marketCrop(crop))`, reject caller-supplied `priceCents`/`price` with `VALIDATION_ERROR`, and require a crop, quantity and direction so a fill has enough information to settle.
- Return `enablingTool` and a real `orderId` that a fill engine can reference; add a `cancel_limit_order` tool so a resting intent can be withdrawn, and make expiry remove the notice on its `dueDay`.

## Evidence

Source-verified: `tools/registry/markets.ts:761-789`; `engine/state/record-state.ts:44-57`; `engine/state/invariants-extra.ts:613-616`; `engine/input-market.ts:878-884`; `engine/insurance-engine.ts:273-279`; `engine/coop-system.ts:49-55`; `engine/finance.ts:420-426`; `engine/marketing-contracts.ts:86-93,953-958`; `engine/supply-shocks.ts:383-391`; `tests/unit/tools/wave-c-integrity.test.ts:82-97`. Seed-1 probe aborted before any tool invocation was observed (F-12).
