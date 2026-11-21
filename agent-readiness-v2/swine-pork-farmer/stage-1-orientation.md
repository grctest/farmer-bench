# Stage 1 — Orientation

The agent must be able to discover the tools and read back the state needed to run a hog enterprise: herd status, weight/growth, market weight classes, care-due work, withdrawal and processing notices, and actionable profit opportunities. The design intent is a compact observation that exposes the decision variables for each active enterprise without leaking engine truth (`lat.md/tools#Observations`, `lat.md/livestock#Livestock and apiary#Herds`, `lat.md/events-markets#Market report rhythm`).

## Intended behavior

- `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons (`lat.md/livestock#Livestock and apiary#Herds`, `src/farmbench/engine/observe.ts#buildObservation`).
- The observation lists up to four opportunity objects with `id`/`tool`/`label`/`requires`, deadline and payable views, and per-herd care-due reasons (`lat.md/tools#Observations`, `src/farmbench/engine/observe.ts:841-848`).
- Live-animal weight classes and cash bids are exposed through `manage_markets` (`lat.md/events-markets#Market report rhythm`, `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`, `#WEIGHT_CLASSES`).

## What works now (verified seed 1)

- `get_herd_status` is reachable and returns each herd's `speciesId`, `head`, `healthPct`, `conditionScore`, `feedQuality`, `waterQuality`, `movements`, `colostrum` and `minerals` state. After buying 40 hogs a second `swine` herd (`H-002`) appears alongside the opening `layer` herd `H-001`.
- `manage_markets` is reachable and the weight-class advice path exists: `WEIGHT_CLASSES.hog = { lightKg: 90, targetKg: 120, heavyKg: 145 }` (`src/farmbench/engine/market-rhythm.ts:30-33`) with `weightClassAdvice` at `:152-154`.
- There is now a generic **herd** profit opportunity (`id: 'herd'`, `tool: 'manage_livestock'`, label "Feed, water and sell herd products", gated on `state.livestock.length > 0`) in `src/farmbench/engine/profit-opportunities.ts:89-92`, so a pig-only farm sees at least one livestock lever. Partly fixes v1 F9.

## What is broken or missing now

- **SP-8 (Medium, STILL OPEN) — no weight/growth or processing readiness in the observation.** `HerdObservation` is `Pick<HerdState, 'id'|'speciesId'|'head'>` plus feed/water/health (`src/farmbench/engine/observe.ts:163-164`). It omits `avgWeightKg`, stage, market readiness and processor-slot availability. A pig farmer cannot tell from the observation whether hogs are near market weight or whether a processing slot is free; the live tick does maintain `avgWeightKg` (`src/farmbench/engine/livestock-tick.ts:755-758`, `:885`), so the data exists but is not projected.
- **SP-8 (cont.) — no pork-specific opportunity.** The opportunity catalog's livestock entries are generic (`herd`, `health`, `digester`); there is no "send hogs to processing"/pork levers keyed on a swine herd near market weight (`src/farmbench/engine/profit-opportunities.ts:89-128`).
- **SP-16 (Low, NEW) — `get_market_status` is not a tool.** The prompt names `get_market_status`; dispatcher returns `UNKNOWN_TOOL`. The real read is `manage_markets` (weight classes) / `get_input_market`. No tool is registered under that name (`grep name: 'get_market_status'` finds nothing in `src/farmbench/tools/`).
- **`get_farm_status` is also not a registered tool** (probe: `UNKNOWN_TOOL`); NAV must be read through `snapshot()` from the facade, not the public dispatcher. Minor orientation drift.
- **v1 F9 status:** partially fixed — the richer opportunity objects and a herd lever now exist; the weight/stage/processor fields and the pork-specific lever remain open (SP-8).

## Exact fixes

1. In `src/farmbench/engine/observe.ts:163-164`, extend `HerdObservation` with `avgWeightKg`, `stage`/`readyForMarket` (derived from `cohortStatus`/`COHORT_MARKET_WEIGHT_KG`) and `processorSlots` (from `manageProcessorQueue`/`processorDeliverySlots`). Populate them in `buildObservation` where herds are mapped.
2. In `src/farmbench/engine/profit-opportunities.ts`, add an opportunity with `id: 'swine_processing'`, `tool: 'send_to_processing'`, `label: 'Send market-weight hogs to processing'`, `requires: 'a swine herd near target weight'`, gated on a swine herd whose `avgWeightKg` is near `WEIGHT_CLASSES.hog.targetKg`.
3. Either register a `get_market_status` alias tool (read-only, returning `cashBidCents` + `weightClassAdvice`) or correct the prompt to name `manage_markets`/`get_input_market`; likewise document that NAV is read via `snapshot(run)`, not a dispatcher tool.
