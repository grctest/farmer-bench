# Stage 6 — Roll/carry

CONFIRMED GAP: no roll action exists..

## What works

- An agent can close one position and open another (`close_position`, `buy_futures`), realizing the difference between two engine quotes.
- `close_position` settles P&L at the deferred mark (`tools/registry/markets.ts:1003-1018`) using balanced entries.

## What is broken or missing for an AI agent

- Recursive search finds no `roll` action for futures; `contractRollOutcome` is for forward-family contracts (`marketing-contracts.ts`), not futures. A manual close+open pays two settlements instead of one roll and has no expiry-aware fee or spread.
- No stop orders exist anywhere (search for stop_order/stopOrder/stopLoss returned nothing), despite the lens phrasing "limit/stop".

## How to fix

- Add `roll_futures(fromPositionId, toDeliveryDay)` that atomically closes and reopens with a published roll band and a single ledger posting.

## Evidence

- Source-verified: recursive symbol search; `tools/registry/markets.ts:980-1045,837-960`; `marketing-contracts.ts:contractRollOutcome`.

Lens: Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

Persona: Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.
