# Stage 1 — Orientation

## Intended behavior

`lat.md/livestock-systems.md#Routine procedures` documents a bounded this-year aquaculture cycle (`buildFishPond`, `stockFishPond`, `harvestFishPond`, `sellFish`) with published provisional prices. `lat.md/tool-catalog.md#Crop and animal expansion` says pond, harvest and sale tools are registered in the livestock and markets domains. `lat.md/tools.md#Observations` says `buildObservation` projects alerts and a bounded `opportunities` list so a text-only agent can act; `lat.md/tool-domains.md#Registry groups` says `listTools` and `toolsForPhase` expose the registry; `lat.md/state-model.md#Active domains` says optional enterprises activate from state presence. `lat.md/enterprise-economics.md#Diversified enterprises` names `get_enterprise_status` as the diversified read surface.

## What works now

- Six fish tools plus one night tool are registered as non-placeholder entries in `src/farmbench/tools/registry/crop-animal-expansion.ts:343-577`: `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_fish_pond`, `advance_aquaculture_night`. Probe `listTools()` confirms all seven with phases `M/A/E`, `*`, and `N`.
- `get_profit_levers` advertises a pond lever: `PROFIT_OPPORTUNITIES` entry at `src/farmbench/engine/profit-opportunities.ts:282-287` (`id: 'pond'`, `tool: 'build_fish_pond'`), gated by `state.fields.length > 0 && state.finance.cashCents > 0` at `:376-377`. Probe: `LEVER has pond? true`.
- Observation publishes a `ponds` view (`PondObservation` at `src/farmbench/engine/observe.ts:223-233`, projection at `:1092-1108`, attached at `:1177`) plus pond alerts at `:1856-1877` (harvest-ready names `harvest_fish_pond`; low health names `care_for_fish_pond`).
- `activeDomains` adds `aquaculture` when a pond exists (`src/farmbench/engine/active-domains.ts:31-32`), and `domainCapabilityMap` reports it (`src/farmbench/engine/active-domains.ts:88-96`). Probe: domains went from `['farm','livestock','machinery','storage']` to include `aquaculture` after build.
- `get_fish_pond_status` publishes pond state plus the published economics (capital/acre, fingerling + feed cost, growth days, lb/fingerling, ¢/lb, per-acre cap) at `src/farmbench/tools/registry/crop-animal-expansion.ts:504-532`. This is a genuinely discoverable price/cost read, even though it is not catalog-backed (F7).
- `build_fish_pond` result now includes `enablingTool: 'stock_fish_pond'` (`src/farmbench/tools/registry/crop-animal-expansion.ts:363-367`), giving the agent an explicit next step.

## What is broken or missing now

- `get_enterprise_status` still returns only `diversified`, `energyEconomics`, `decommissionLiabilityCents`, `offerings` (`src/farmbench/tools/registry/diversification.ts:213-236`). Probe confirmed no `aquaculture` key, even after a pond is built. This is the legacy F2 discovery gap, still open in that surface.
- Observation `opportunities` never surfaces the pond lever. `visibleProfitOpportunities` sorts by relevance (`src/farmbench/engine/profit-opportunities.ts:481-494`), the pond lever scores only 25 when a pond exists (`:457-458`), and `buildObservation` slices the top four (`src/farmbench/engine/observe.ts:1142-1143`, `MAX_OBSERVED_OPPORTUNITIES = 4` at `:43`). Probe: before and after build/stock, the four shown are `poultry`, `crop`, `livestock_processing`, `herd`. A text-only agent that never calls `get_profit_levers` cannot learn ponds exist from its observation.
- The `manage_fish_pond` provider-facing input schema omits `pondId`. `input-schema-fallbacks.json` has per-tool entries for `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish` but not `manage_fish_pond`; `pondId` is not in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-145`) and `fallbackArgKeysFor` merges only per-tool keys plus that common set (`:148-155`). Probe `exportToolSchemas()`: `stock_fish_pond` and `harvest_fish_pond` list `pondId`, `manage_fish_pond` does not. Dispatcher validation still accepts `pondId` via the broad `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts:294-303`), so a hand-written call works, but a schema-driven native caller cannot construct a targeted care call. (N3)
- The `aquaculture_year` lifecycle driver only polls `get_enterprise_status` (`src/farmbench/runner/lifecycle-drivers.ts:680-687`), which carries no pond data, so that "coverage probe" does not exercise the pond. (N9)

## Exact fixes

1. Add `aquaculture: state.extendedSystems?.aquaculture ?? { ponds: [] }` plus the published economics to the `get_enterprise_status` data at `src/farmbench/tools/registry/diversification.ts:216-235`.
2. Raise the pond opportunity's relevance above the always-available static levers when a pond exists (e.g. `return pondCount > 0 ? 31 : 0;` at `src/farmbench/engine/profit-opportunities.ts:457-458`) so it can enter the top-four slice at `src/farmbench/engine/observe.ts:1142-1143`, or rotate the slice to include newly active domains.
3. Add a `manage_fish_pond` entry with `pondId` to `src/farmbench/tools/input-schema-fallbacks.json` (preferred) or add `pondId` to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts:24-145`.
4. Change the `aquaculture_year` driver call at `src/farmbench/runner/lifecycle-drivers.ts:685` from `get_enterprise_status` to `get_fish_pond_status`, and assert in `tests/unit/agent-readiness-wave-h.test.ts` that the driver output carries pond state.
