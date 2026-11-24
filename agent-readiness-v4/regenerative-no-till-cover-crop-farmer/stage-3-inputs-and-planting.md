# Stage 3 — Inputs and planting (v4)

## Intended behavior

`prompts/22-regenerative-no-till-cover-crop-farmer.md` §3.3 asks for `order_input` of seed/cover seed/amendments, `plant_field`, `plant_intercrop`, `apply_soil_amendment` and `get_amendment_status`, with expressible schemas for a native tool caller.

## Current state

**Works (source-verified, runtime not re-probed).** Fallback schemas merge `fieldId`/`field_id` into every generated schema and `amendmentId`/`companionId` for the amendment and intercrop tools (`src/farmbench/tools/input-schema-fallbacks.ts`; RN-5). Compost N is applied through an invariant-preserving per-tick flux (`src/farmbench/engine/crop-nutrients.ts:33`, `src/farmbench/engine/agronomy.ts:13,629`; RN-1/RN-14); mycorrhizal uptake is clamped (RN-2); biochar persists across year indices capped at 730 days (`src/farmbench/engine/soil-amendments.ts:82-96,121-131`; RN-11). Root crops now get a hard `COLD_SEEDBED_ZERO_YIELD` refusal at order time (`src/farmbench/tools/registry-work-order-planting.ts:749-762`), which reduces silent zero-yield risk for this persona when it plants roots.

**Broken/missing.** RNV-4: `get_amendment_status` still reports the full catalog N credit (`src/farmbench/tools/registry/soil-amendments.ts:71`) rather than the amortized per-tick rate actually applied (`crop-nutrients.ts:33`). No amendment-status key appears in `get_field_status` (RNV-2).

## Fix

Report both season-cap and per-tick N credits from the same helper used by the engine; add a cumulative-cap regression. Exact fix in `findings-and-fixes.md`.

## Verdict

Inputs and amendments are reachable, schema-complete and settled safely; the status read overstates the immediate N benefit.
