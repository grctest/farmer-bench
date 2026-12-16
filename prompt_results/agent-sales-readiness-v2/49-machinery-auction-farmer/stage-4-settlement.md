# Stage 4 - Settlement

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#auctionSettlement` (2090), `#machineBookValueCents` (1902), `src/farmbench/tools/registry/machinery-auction.ts` settle branch (262-353).

## What works

When the reserve clears, `settle_machine_auction`:

- computes `settlement = auctionSettlement(realised.grossCents)` (3% commission + 15,000c transport, net floored at 0);
- posts a balanced ledger entry: debit `cash` for net proceeds, credit `equipment` for book value, credit `other_income` for gain or debit `equipment_disposal_loss` for loss (`machinery-auction.ts:271-308` through `applyEffects`);
- removes the machine from `state.machinery.machines` and marks the listing `sold` (`machinery-auction.ts:319-334`).

Live callers of `auctionSettlement`: the auction settle tool, `sell_structure` (`structures.ts:254`), value-added resale (`value-added-processing.ts:231`), dryer disposal (`machinery.ts:2072`) and the quote tool.

## What is broken

- `machineBookValueCents` caps each machine's basis by the **whole** `equipment` ledger balance (`machinery.ts:1902-1917`, called at `machinery-auction.ts:265-268`). With several machines the first sale can absorb the shared balance, so later sales book larger gains; gain/loss attribution is not per machine.
- `auctionSettlement` floors `netCents` at 0 (`machinery.ts:2107`): a hammer below commission+transport still removes the machine and never charges the unpaid transport.

## Fix

Persist a per-machine carrying value (or allocate the equipment balance by machine book share) before computing gain/loss; post the transport shortfall when `gross - commission - transport < 0` instead of clamping.
