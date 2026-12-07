# Stage 8 - Settlement and evidence

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. Ledger delta: **not re-probed**.
Status: **partially works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Cash posted | `sellSpotLot` posts cash/crop_sales | `src/farmbench/tools/registry/market-channels.ts:1148` | source-verified |
| Florist demand posts cash | `postLedgerEntry` cash debit / crop_sales credit | `src/farmbench/engine/flower-enterprise.ts:404` | source-verified |
| Inventory debited | `sellSpotLot` consumes the lot; demand settlement rewrites leftover to cull | `src/farmbench/engine/flower-enterprise.ts:373` | source-verified |
| Grade in price | `qualityAdjustedPriceCents` inside settlement | `src/farmbench/engine/market-sale-paths.ts:562` | source-verified |
| Standing in price (twice) | see Stage 4 | `src/farmbench/tools/registry/market-channels.ts:1095`, `:1113` | source-verified |
| 365-day evidence | would require a dispatcher probe | - | not re-probed |

## Trace

A raw bunch sale prices `channelPrice` (standing premium) through the grade haircut and lot-value cap, then posts cash and consumes the lot. A florist-demand settlement prices each taken lot at its persisted grade and culls the unsold remainder. Both move cash and inventory together.

## What works

Grade truth reaches cash and inventory on both outlets.

## What is broken

Standing is over-weighted (F63-1); no 365-day ledger evidence was produced.

## Fix

Close F63-1, then probe two seeds: a `florist_a` lot must post more cash than a `florist_c` lot at equal bunches, and a high-standing buyer must match the single-multiplier formula.
