# Stage 5 — Friction

For the agent's ledger reconciliation to be meaningful, the advertised friction must actually leave cash. It does: `spotSaleFrictionCents` is called inside the live `sell_spot` handler and its total is posted as a `marketing` debit / `cash` credit, after which `finance.cashCents` is recomputed from the ledger. This is a real cash deduction, not a displayed estimate or a notice-only result.

## What works

- `spotSaleFrictionCents` (`src/farmbench/engine/transaction-friction.ts:312-337`) sums three bounded components: bid/ask spread from `bidAskSpreadCents` (`:17-21`), a 20 bps fee (`SPOT_SALE_FEE_BPS`, `:290`, via `transactionFeeCents` `:29-39`) and a 5 bps quantity-scaled slippage (`SPOT_SALE_SLIPPAGE_BPS`, `:296`, via `slippageCents` `:47-60`). Its doc notes tool call sites use this module's copy, not the duplicate in `operational-rule-helpers.ts`. [[lat.md/engine-support#Effects and commands]]
- Live caller: `src/farmbench/tools/registry/markets.ts:544-551` passes `quantity: result.paidQuantity`, `bidUnitCents: effectivePrice`, `askUnitCents: price`, `revenueCents: result.revenueCents`. The spread is therefore driven by the difference between the graded quote and the raw market quote, so reputation/grade changes mechanically create friction.
- The friction is charged to cash: `postLedgerEntry` posts `marketing` debit and `cash` credit for `friction.totalCents` (`markets.ts:552-569`), then `soldState.finance.cashCents = accountBalanceCents(frictionLedger, 'cash')` (`:570-577`). The result reports `frictionCents` and `netRevenueCents = revenueCents − queueCostCents − frictionCents` (`:677-690`).
- A second live caller applies the same friction to product sales (`markets.ts:1137-1159`); queue idle time is charged to cash as well (`:579-609`). Unit coverage exists at `tests/unit/engine/markets-lien-buyer-default.test.ts:106-126`. [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- The engine settlement primitive itself does **not** apply friction. `sellSpotLot` (`src/farmbench/engine/markets.ts:376-502`) adds full `revenueCents` to cash and only subtracts an explicit `dryingFeeCents`; its doc at `transaction-friction.ts:285-289` says "Applied by sell invokes in the tools layer; the engine settlement is unchanged." Any caller that uses `sellSpotLot` directly (six production callers, stage 7) settles without spread/fee/slippage. For a persona whose entire claim is "cash rose by exactly the engine quote minus friction", only the tool path satisfies that.
- `get_transaction_friction` is a separate read-only tool that returns a round-trip loss (`markets.ts:742-748`), not the quote-specific breakdown the sale will charge; an agent cannot pre-compute the exact friction without calling `spotSaleFrictionCents` conceptually.
- Because friction is posted only when `friction.totalCents > 0` (`markets.ts:552`), a neutral-reputation, same-price sale with tiny quantity can round spread/fee/slippage to zero. That is consistent with the published bps math, but means the "no frictionless sale" intent at `transaction-friction.ts:285-289` is not guaranteed at small sizes.

## How to fix

- Make `sellSpotLot` accept a state-derived friction/marketing debit parameter (or apply the canonical friction internally) so direct engine callers cannot settle frictionlessly; keep the tool-layer charge as the single source of truth to avoid double-posting.
- Add a `get_sale_estimate` read that returns the exact `SpotSaleFriction` breakdown for a lot and quantity, using the same helper and the quote from F-03.
- Add a minimum friction floor (the helper already supports `minimumFeeCents` at `transaction-friction.ts:29-39`) if the published "never frictionless" claim must hold for tiny sales.

## Evidence

Source-verified: `engine/transaction-friction.ts:17-21,29-39,47-60,285-337`; `tools/registry/markets.ts:544-578,579-609,677-690,742-748,1137-1159`; `engine/markets.ts:376-502`; `engine/state/invariants.ts:696-701` (ledger/cash equality); test `tests/unit/engine/markets-lien-buyer-default.test.ts:106-126`. Probe did not exercise the sale, so the cash deduction is source-verified. [[lat.md/finance#Ledger]] [[lat.md/validity#Calibration and performance]]
