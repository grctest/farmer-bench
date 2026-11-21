# Stage 3 — Application (product conversion, work orders, lime/pH)

The agent converts a chosen lb-N/ac rate into a soil nutrient application through a real, settled work order, and can correct pH with lime.

## Intended behavior

`lat.md/crops.md#Nutrients and fertilizer`: `fertilizerNutrientApplication` converts product rates to N/P/K, `isFertilizerProductId` validates products, and `soil.ts#applyNutrients` / `#applyLime` mutate soil. `lat.md/tool-catalog.md` places these in the field-work and work-order groups; `lat.md/scheduler.md` says work orders are the single mutation path for field operations.

## What works now

- **Product validation/conversion is live.** `src/farmbench/engine/fertilizer.ts:17 isFertilizerProductId` and `:32 fertilizerNutrientApplication` convert `fertilizer-n|p2o5|k2o` rates into kg/ha elemental nutrient (`src/farmbench/catalog/data/products/fertilizer.json` lists the three products, N at 55¢/lb). Probed order: 6,000 lb N cost 297,000¢ after a 10% bulk discount and delivered to `L-PO-000002`.
- **Fertilizer work order settles for real.** Probe (`probe-nitro-flow.ts`): `order_input` → next-morning delivery → `fertilise_field {field_id,product_id:'fertilizer-n',rate_lb_ac:150,machine_id:'utility_tractor_75',operator:'W-owner'}` returned status `active`, then settled to a `fertilize_soil` record in `get_fertilizer_applications` (`completedTick:5, rateLbPerAcre:150, quantityLb:6000`) and moved soil N 52.5 → 249.88 kg/ha and nitrate 35 → 203.13 kg/ha. When the machine was busy, a second order came back `queued` with `queuedReason:'MACHINE_BUSY'` rather than silently charging (`probe-nitro-flow.ts`) — the post-v2 capacity binding holds.
- **Split-N and spreader/implementation helpers are wired.** `splitNitrogenEfficacy` is applied at `src/farmbench/engine/crop-operations.ts:194`, `ureaIncorporationEfficacy` at `:198`, and the spreader/spill audit at `src/farmbench/tools/registry-work-orders.ts:560-567,806`. The `fertilise_field` fallback schema exposes `growthStageAtApplication`, `uniformityPct`, `wornSpreader`, `calibrationDaysAgo`, `spillKg`, `incorporationPlanned` (`probe-nitro-apply.ts`), so these levers are agent-passable.
- **Lime/pH is live.** `applyLime` shifts pH toward 6.8 (`src/farmbench/engine/soil.ts:492`) and `phQualityFactor` feeds crop quality (`src/farmbench/engine/agronomy.ts:995`). `apply_lime` is exposed (`src/farmbench/tools/registry/field-work.ts:413`) with a work-order handler (`src/farmbench/tools/registry-work-order-lime.ts:50`). A fresh-farm call returned `INSUFFICIENT_INVENTORY` for 80 tons of lime (correct — the agent must buy lime first), and a `PHASE_NOT_ALLOWED` when the phase had auto-advanced to reflection (`probe-nitro-stages.ts`).

## What is broken or missing now

- **Schema/handler alias mismatch** (NM-8, Medium). `REQUIRED_TOOL_ARGS.fertilise_field` lists `['rate_lb_ac','rateLbPerAc']` as accepted rate aliases (`src/farmbench/tools/registry.ts:263-267`), and the closed provider schema therefore advertises `rateLbPerAc`, but the handler reads only `input['rateLbPerAcre'] ?? input['rate_lb_ac']` (`src/farmbench/tools/registry-work-orders.ts:416-418`). A probe using `rateLbPerAc` passed validation but got `VALIDATION_ERROR: rate must be finite and positive, or a planned zone prescription must exist` (`:447-455`). The documented key `rate_lb_ac` works; the alias is a trap.
- **Fertilizer and lime are not stocked at opening.** The seeded inventory has diesel, layer ration, straw bedding and spare parts only (`probe-nitro-apply.ts`). Every nitrogen action must first `order_input` and wait next-morning delivery; this is a legitimate cost but adds a day-of-planting dependency the guidance tools do not mention (no `pendingInputs` hint coupled to a fertilizer plan).

## Exact fixes

1. Add `rateLbPerAc` to the handler reads at `src/farmbench/tools/registry-work-orders.ts:416-418` (or remove it from `REQUIRED_TOOL_ARGS` at `src/farmbench/tools/registry.ts:266`) so validation and handler vocabularies agree (NM-8).
2. Have `get_corn_mrtn_n_rate_band` return, alongside the rate, `enablingTool: 'order_input'` and the required input product id/quantity when the farm has no `fertilizer-n` inventory or has a pending delivery, so the agent can pre-order N before the planting window.
