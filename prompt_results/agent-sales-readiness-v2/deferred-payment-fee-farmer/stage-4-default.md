# Stage 4 - Default

- Status: **advisory-only** (implemented but unreachable).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` (148), `#BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` (163), `#buyerDefaultKey` (151), reads at `:316` and `:857-926`.

## What works

If a `buyer_default:<contract>` marker exists, collection applies a 50% haircut to the receivable, posts the haircut to `marketing`, loses 25 standing points, blacklists the buyer, books a bounded collection at the 0% recovery rate and files a notice. The formula would apply once and would not double-charge a storage fee (there is none).

## What is broken

Nothing in production writes `buyerDefaultKey`: the only writers found are unit tests (`tests/unit/engine/markets-lien-buyer-default.test.ts:225`, `:254`). The buyer-default path is therefore unreachable end-to-end, which `lat.md/marketing-channels.md` also states.

## Fix

Wire a buyer-default event (e.g., a collection failure after a grace period, or an NPC buyer event) that writes the marker once, or delete the dead path and document that deferred-pay default is not modelled.
