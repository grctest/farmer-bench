# Stage 3 — Prevention

**Current state: works at handler level; provider-facing schema gap remains (RF-18).**

`complete_upkeep` is registered and posts real labour/materials cost (`src/farmbench/tools/registry/finance.ts:783-851`, engine helper `src/farmbench/engine/upkeep.ts#completeUpkeepItem`), handling `NOT_FOUND`/`ALREADY_SETTLED`. Payroll, tax filings and lender covenants settle through their night passes; security controls/patrols and `buy_ppe` are reachable.

**Gap.** `itemId` is absent from `COMMON_TOOL_ARG_KEYS` and `complete_upkeep` has no entry in `input-schema-fallbacks.json`, so `fallbackInputSchema` (with `additionalProperties: false`) cannot express the argument a schema-driven provider needs. Payable-wall visibility is otherwise sound. **Fix:** add `itemId`/`item_id` (and `filedAcres` for acreage reports) and regenerate. Source-verified, runtime not re-probed.
