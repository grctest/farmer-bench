# Stage 5 — Sale execution

The section-4 sale tool must be exposed to native tool callers and settle real inventory and revenue. **It does both** — `sell_product` removes inventory lots and posts a balanced cash/inventory/sales ledger — but it is an *instant spot sale that has no processor pickup and no weather discount*, so the documented sale tool cannot execute the persona's logistics strategy. Two other, overlapping paths (`send_to_processing`, `manage_livestock processor_delivery`) carry the pickup mechanic but price the same animals differently. [[lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing]] [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

## What works

- `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:148-728`) is registered as `sell_product` in the markets domain (`src/farmbench/tools/registry/markets.ts:1095-1145`, handler call at `:1117-1123`) and is phase-gated/dispatcher-reachable. It rejects caller price marks (`PRODUCT_PRICE_ARGS`, `:100-110,156-168`), enforces inventory (`:255-265,612-641`), removes lots (`:614-634`), posts a balanced `cash`/`inventory`/`livestock_sales` ledger (`:643-671`), updates `finance.cashCents` from the ledger (`:672-685`), and records sale reputation. This is real settlement, not a no-op.
- `send_to_processing` (`markets.ts#send_to_processing:1361-1603`) and `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts:414-...`) both remove live head, book a `receivables`/`livestock_sales` receivable, and append a `kind:'processing'` scheduled item (`:1542-1576` and `:541-565`). Sale gates (withdrawal/standstill/quarantine) are enforced (`:1396-1425`, `:430-468`).
- `species`, `quantity`/`qty`, `head`/`headCount`, and `channel` are expressible: they appear in the per-tool fallback keys and `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`; [[lat.md/tool-domains#Schema fallbacks]]).

## What is broken or missing for an AI agent

- **F-01 — the sale tool bypasses pickups entirely.** `sellLivestockProduct` creates no `state.scheduled` item, never calls `processorPickupOutcome`, and its price formula (`:551-557`) has no weather/discount/delay term. An agent that uses the section-4 tool (as the prompt instructs) can never trigger the mechanic in [stages 2–4]. Animal products must first be minted into a lot via `process_livestock`/`cull` (`registry/animal-care.ts:791`) and then sold spot; that whole chain is weather-blind.
- **F-05 — `weightKg` and `transport` are not expressible by a native caller.** Provider-facing schemas are closed (`additionalProperties:false`, `registry.ts#fallbackInputSchema:234-247`) and generated from `fallbackArgKeysFor(name)` (`:239-247`). `sell_product` (32 keys) and `send_to_processing` (32 keys) have no `weightKg`; `transport`/`transportCondition` are also absent. `weightKg` exists only in the broad global `all` set and in unrelated tool entries, never merged into these schemas. Even if smuggled past dispatch (the dispatcher's `validationInputSchema` is broad, `registry.ts:294-303`), `sellLivestockProduct` ignores `weight` entirely and `send_to_processing` derives weight from `herd.avgWeightKg` (`:1463-1472`).
- **F-06 — two overlapping processor paths disagree.** `send_to_processing` weight-grades payout via dressing shares and welfare×transport (`:1463-1524`), sets a fixed `today+14` due date (`:1542`), and does not call `processorDeliveryAcceptance`. `manage_livestock processor_delivery` uses `auctionBookValueCentsPerHead`, calls `processorDeliveryAcceptance` with caller `minWeightKg`/`maxWeightKg` (defaults 0/10000 → inert weight gate; `registry-livestock-depth.ts:452-468`), uses a slot-day due date, and appends a herd movement. Both mint the same `PROC-...` items, so an agent gets different prices and gates depending on which tool it finds.
- **Channel on animal sales is a no-op** (`saleChannel = ''` for all non-honey products, `registry-livestock-sales.ts:212`), so "processor channel terms" cannot be chosen.

## How to fix

- Make `sellLivestockProduct` (or a documented `sell_to_processor` tool) create a scheduled processing item and apply the pickup outcome before settlement, unifying the section-4 sale with stages 2–4 (F-01).
- Add `weightKg`/`weight`, `channel`, and `transport`/`transportCondition` to the closed schemas via hand-written `inputSchema` entries (or add them to `COMMON_TOOL_ARG_KEYS`) and actually read a caller `weight` as an override to `avgWeightKg` for grading (F-05).
- Consolidate `send_to_processing` and `manage_livestock processor_delivery` into one handler with one pricing/gating model; keep the other as a thin alias (F-06).
- Remove or honour the `channel` argument for animal products.

## Evidence

Source-verified: `registry-livestock-sales.ts:100-110,148-265,551-728`; `markets.ts:1095-1145,1361-1603`; `registry-livestock-depth.ts:414-565`; `registry.ts:234-247,294-303,370-400`; `input-schema-fallbacks.ts:115-247` + `input-schema-fallbacks.json` (`sell_product`, `send_to_processing` have no weight key). Runtime probe unavailable (environment EIO), see folder README.
