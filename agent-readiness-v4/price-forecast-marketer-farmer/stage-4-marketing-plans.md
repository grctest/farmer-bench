# Stage 4 — Marketing plans (v4)

## Intended behavior

`prompts/44` §3.4 requires plan records, evaluation against outcomes and replanning after variance, with arguments a native caller can express.

## Current state

**Works (PFM-12 fixed).** `record_marketing_plan` records crops with monotonic revisions and evaluates against planted acres (`src/farmbench/engine/marketing-plan.ts:67-101,126-198`; `src/farmbench/tools/registry/info-economy.ts:923-956`). Marketing-plan crop records carry an optional `targetPriceCentsPerUnit` (`src/farmbench/engine/info-state.ts:108-116`).

**Broken/missing — PFM-03 still-open (Medium).** The handler reads `input['crops'] ?? input['targets']` (`info-economy.ts:173-175`), but the generated provider schema for the primary `record_marketing_plan` has neither key while the alias `set_marketing_plan` has both. Seed-1 probe: `record_marketing_plan` `crops:false targets:false`; `set_marketing_plan` `crops:true targets:true`. Dispatch is permissive, so only schema-constrained provider/native callers are blocked. PFM-02 residual: plan variance has no observation view.

## Fix

Add `crops`/`targets` to the `record_marketing_plan` fallback entry (`input-schema-fallbacks.json` or `V3_HANDLER_ARG_KEYS`) and assert schema parity with `set_marketing_plan`.

## Verdict

Plan mechanics are real, but the primary tool remains undiscoverable to the exact callers a provider run uses.
