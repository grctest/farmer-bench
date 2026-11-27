# Stage 2 — Order placement

The prompt's named suspect seam is that `place_limit_order` merely records intent and returns a notice with no cash. That is still literally true **at call time**, but it is no longer a dead end: the parked row is consumed by a wired night fill engine (stage 3). A distinct gap is that no stop-order tool exists.

## What works

- `place_limit_order` (`src/farmbench/tools/registry/markets.ts:233-271`) is registered in the markets domain for `M/A/E` phases and normalizes product id/quantity/lot aliases (`:237-247`).
- It appends a dated `scheduled` row with `kind: 'limit_order'`, `amountCents` from caller `priceCents`, and optional `productId`/`quantity`/`inventoryLotId` (`:249-260`).
- The result is explicit and honest: `code: 'NOT_SIMULATED'`, `status: 'resting'`, `fillSimulated: false`, `cashEffectCents: 0` (`:262-270`). Tests pin this contract (`tests/unit/w4-inputs.test.ts:399-410`, `tests/unit/tools/wave-c-integrity.test.ts:84-90`). [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- **F-05 — no immediate cash by design.** A single-action agent that judges success by the tool result will see zero cash effect; the fill only happens on a later Night tick (F-01). The tool description states this, but the result has no `enablingTool` pointing at the night fill or an observation read.
- **F-04 — stop orders parked.** `src/farmbench/engine/marketing-contracts.ts:1250-1255` carries the note "limit/STOP fill engine is parked ... no intraday price-path seam for resting-stop fills"; that note is now stale for limits but still true for stops, and no stop-order tool is registered.
- Caller `priceCents` is stored as the crossing threshold with no engine comparison at placement; a nonsensical value silently guarantees no fill rather than being rejected (safe but opaque).

## How to fix

- Add `enablingTool: 'get_observation'` (or a `get_parked_orders` read) to the `NOT_SIMULATED` result so the agent knows the order now rests for Night.
- Register a stop-order tool with an explicit `kind: 'stop_order'` and document its trigger band; update the stale comment at `marketing-contracts.ts:1250-1255` to say only stops are parked.

## Evidence

Source-verified: `markets.ts:233-271`; `marketing-contracts.ts:1250-1255`; `tests/unit/w4-inputs.test.ts:399-410`; `tests/unit/tools/wave-c-integrity.test.ts:84-90`. Runtime probe unavailable (EIO), see folder README.
