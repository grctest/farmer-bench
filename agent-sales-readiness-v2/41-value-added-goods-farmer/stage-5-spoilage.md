# Stage 5 — Spoilage

The persona must hold a lot past shelf life and see the sale rejected before any cash is posted. Both the night spoilage transition and the sale-time rejection are now live; the remaining weakness is that the spoilage "loss" is only a NAV write-down with no salvage channel.

## What works

- `advanceProcessingNight` (`src/farmbench/engine/value-added-processing.ts:588-628`) finds batches whose `producedYearIndex*365 + producedDay + shelfLifeDays` has passed (`:595-600`), sets `spoiled:true` on the batch (`:620-624`) and reduces the matching lot's `valueCents` by `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:208,605-613`).
- The night pass is wired: imported at `src/farmbench/engine/labor-system.ts:58` and invoked at `:554`, so owner-only farms still age finished goods. [[lat.md/simulation#Tick ordering]]
- Both sale outlets check the batch flag before settlement: `markets.ts:108-112` and `market-channels.ts:373-388` return `EXPIRED_PRODUCT` with unchanged state.
- `EXPIRED_PRODUCT` is a registered tool code (`src/farmbench/tools/tool-codes.ts:208`) and is also used by work-order reconciliation (`src/farmbench/tools/registry-work-orders.ts:578`).
- The spoilage alert is published (stage 1) and now carries an inferred enabling tool.

## What is broken or missing for an AI agent

- The haircut reduces `lot.valueCents` but leaves `quantity` unchanged (`value-added-processing.ts:605-613`), and no sale path will buy a spoiled lot. The loss is NAV-only (`src/farmbench/engine/scoring.ts:377`) with no realised salvage proceeds.
- `get_observation` shows only `spoiledBatches` (`observe-alerts.ts:1140-1152`); it does not say which lot or by how much NAV fell.
- `sell_direct`'s spoilage check is coupled only to the provisional-price branch (`:373-388`); a non-`processed_` lot with a matching batch would still be checked, but no batch origin is required there, unlike `sell_product` (stage 4).

## How to fix

- Define a bounded salvage outlet that may buy `spoiled` lots at the haircut price, gated on `spoiled && !allowSalvage`, so the loss can be realised; otherwise document the NAV-only semantics explicitly.
- Echo `spoiledLotIds`, `valueWrittenDownCents` and `expiresOnAbsoluteDay` in `Observation['valueAdded']` and in `get_value_added_status`.
- Require a matching batch `outputLotId` on the `sell_direct` spoilage check too.

## Evidence

- `src/farmbench/engine/value-added-processing.ts:208,588-628`; `src/farmbench/engine/labor-system.ts:58,554`; `src/farmbench/tools/registry/markets.ts:108-112`; `src/farmbench/tools/registry/market-channels.ts:373-388`; `src/farmbench/tools/tool-codes.ts:208`; `src/farmbench/engine/scoring.ts:377`. [[lat.md/compliance-trade#Food safety]] [[lat.md/crop-operations#Value-added processing]]
- Probe availability: `--seed 1` blocked by EIO; no expired-lot cash comparison was measured in this audit.
