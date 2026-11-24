# Stage 3 — Colony management (v4)

## Intended behavior

`prompts/06-honey-farmer.md` §3.3 require `manage_bees` actions `inspect`, `feed`, `water`, `treat`, `requeen`, `split`, `reposition` to be routed by the single tool, with real Varroa/winter-loss mechanics and no duplicate `manage_bees` registration.

## Current state

**Works.** Exactly one `manage_bees` tool entry (`src/farmbench/tools/livestock/apiary.ts`) fans out to the action handlers in `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` and `registry-livestock-bees.ts`; no duplicate/shadowing registration exists. All action names appear in `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`-backed schemas (HF-1 fixed). Forced-treatment condemnation is enforced in `manageBeesTreat` and now explained by the state-aware `get_bee_treatment_guard` (HF-18 fixed). Winter survivors are now derived from `apiaryWinterSurvivors` at `src/farmbench/engine/bees.ts:1221` (HF-4 partial fix).

**Broken/missing — HF-7 (High, still-open).** `manageBeesWater` (`registry-livestock-bees-actions.ts`) writes `waterL`, but the only `waterL` reference in `src/farmbench/engine/bees.ts` is the type field (`:62`) — no engine system reads it; winter consumption uses `honeyKg` then `syrupReserveKg`. Watering is therefore a functional no-op. HF-4 residual: the calibrated bloom calendar drives only alerts/`inBloom`, not nectar gating.

## Fix

Consume `waterL` in `createApiarySystem` (`src/farmbench/engine/bees.ts#createApiarySystem:726`) as a per-tick reserve with a health/nectar penalty when empty, and publish it in `ApiaryObservation`; wire bloom-calendar nectar gating.

## Verdict

All colony actions are reachable and treatment is gated; watering is still inert.
