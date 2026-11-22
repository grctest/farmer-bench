# Stage 4 — Signal interpretation

Interpretation is the persona's edge: read a bid, read a sell/wait signal, compare with lot size and herd weight, and commit to a concrete sale. The primitives for each half exist — bids/advice are readable and lots/herds are observable — but there is **no state or tool that records the combined decision**, and the only "park an intention" tool is explicitly non-executing. The agent can reason about a sale, but it cannot hand that reasoning to the engine in a way that changes anything.

## What works

- The two signals can be fetched in any interactive phase with `manage_markets action=bid` and `action=weight` (`src/farmbench/tools/registry/market-rhythm.ts:55-96`); the tool is registered for M/A/E phases (`registry/market-rhythm.ts:27`).
- Lot size, grade, moisture, and stored value are readable via `get_inventory` (`src/farmbench/tools/registry/observe.ts:333-350`), and herd `avgWeightKg`/`head` via `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:71`) and `buildObservation` (`src/farmbench/engine/observe.ts:723-725`). An agent can therefore form a real "sell this many bushels / this many head" decision.
- Real executors exist for both halves of the decision: crop lot sale via `sell_spot` (`src/farmbench/tools/registry/markets.ts:158-714`) and livestock sale via `send_to_processing` (`:1359+`) or `sell_product` (`:1030-1178`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- **No decision seam.** No `state` field stores "signal seen → sell/wait decision for lot/herd"; a grep of `src/farmbench` finds no such symbol. Every round the agent re-derives the decision from scratch, and nothing downstream can audit whether it followed the signal.
- **No link from bid to executable price.** `sell_spot` takes `lotId`, `crop`, `quantity`, `scheduleHaul`, and delivery fields but no `bidCents`/`signalId` (`src/farmbench/tools/registry/markets.ts:158-214`); the result carries `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, and grade but no `bidCents`, `advice`, or `captureCents` (`:654-703`). An agent cannot verify after the fact whether interpreting the signal helped.
- **The only intention-parking tool is a dead end.** `place_limit_order` appends a `SCHED-n` notice with `status:'resting', fillSimulated:false, cashEffectCents:0` (`src/farmbench/tools/registry/markets.ts:761-789`); no scheduled-item processor handles `kind:'limit_order'` (see Stage 6).
- **No enabling tool or worked example accompanies the signals.** The `market_rhythm` opportunity only says "Opt into scheduled market report days" (`src/farmbench/engine/profit-opportunities.ts:284-288`), so the agent has no published recipe connecting `bidCents`/`advice` to `sell_spot` arguments. [[lat.md/tool-domains#Work-order tools]]

## How to fix

1. Add a `saleDecision` seam keyed by lot/herd with `{signalDay, bidCents, advice, decision:'sell'|'wait', decidedQuantity}` and echo it into `buildObservation` for auditability.
2. Extend `sell_spot` and `send_to_processing` to accept `signalId`/`decision` metadata and return `bidCentsAtDecision`, `adviceAtDecision`, and `captureCents` in their result data.
3. Replace the no-op limit-order path with an executable `place_signal_order` that fills at the engine quote bounded by `cashBidCents`, or at minimum make `place_limit_order` return the exact `sell_spot` arguments the agent should call.

## Evidence

- `src/farmbench/tools/registry/market-rhythm.ts:27,55-96`; `src/farmbench/tools/registry/observe.ts:333-350`; `src/farmbench/tools/registry/foundation.ts:71`; `src/farmbench/engine/observe.ts:723-725`; `src/farmbench/tools/registry/markets.ts:158-214,654-703,761-789,1030-1178,1359+`; `src/farmbench/engine/profit-opportunities.ts:284-288`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
