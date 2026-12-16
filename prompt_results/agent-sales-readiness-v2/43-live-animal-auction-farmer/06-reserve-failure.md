# Stage 6 — Reserve failure

Question: does a below-reserve auction leave the animal unsold and record a real loss in state or
ledger?

## What works

- **source-verified** `auctionSale` returns `sold: false`, `reason: 'RESERVE_NOT_MET'`, zero gross/fee/net and `buyerId: null` when the best bid is below reserve (`src/farmbench/engine/livestock-processing.ts:724-750`).
- **source-verified** The tool returns `AUCTION_UNSOLD` with that result and leaves `state` unchanged (`registry-livestock-depth.ts:433-437`), so the herd keeps its animals and no cash moves.

## What is broken

- **source-verified** No unsold loss is recorded: no yardage, commission, transport, shrink or standing hit, and no persisted unsold marker. An animal hauled to the ring and passed in costs nothing, which contradicts the prompt's requirement and real auction economics.
- **source-verified** The `AUCTION_UNSOLD` result carries no `enablingTool` or advice (e.g. lower reserve, retry another day, direct sale).

Fix: charge the yardage/transport for an unsold lot, record a persisted pass-in marker with standing consequences, and return an enabling tool.
