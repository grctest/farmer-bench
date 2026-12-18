# Stage 2 — Light programme

**Question:** does the agent set light hours through a real tool with bounded cost and a persisted value?

**Answer:** The tool is real, the value is bounded and persisted, and the cost is bounded — at zero. There is no electricity bill, welfare penalty or seasonal daylight input, so the lighting decision has no trade-off.

## What works (source-verified)

- `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (`:23`) registers `manage_poultry`, domain `livestock`, phase `M/A/E`, with `action` enum `['register','set_eggs','place','light','molt','status']`. The `light` branch (`:200–226`) accepts `herdId`/`herd_id`, optional `batchId`/`batch_id`, and required `hours`; the closed `inputSchema` (`:115–132`) covers both spellings.
- The handler forwards to `src/farmbench/engine/poultry.ts#setLayerLightProgram` (`:531`) with `state.clock`. That function:
  - refuses `NOT_FOUND` when the herd or `poultryCycle` is absent;
  - refuses `VALIDATION_ERROR` for non-finite `hours` outside `[LAY_LIGHT_HOURS_MIN=8, LAY_LIGHT_HOURS_MAX=18]` (`:543–549`);
  - stamps `photoperiodHours` on the one named batch or on **every** eligible (`laying`/`rearing`) batch when `batchId` is omitted (`:550–569`), so a multi-batch house cannot be left partly on the 12 h default;
  - returns `NOT_READY` / `UNKNOWN_BATCH` with no state change when there is no eligible target.
- The write is a real state mutation through `withCycle` → `withHerd`; the dispatcher commits the replacement state and hashes it. `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` (`:489–490`) re-checks the 8–18 h bound on every validated tick, so an out-of-range persisted value fails closed.
- The stamped value is the **single input** to `layerLayMultiplier` (`poultry.ts:647`) and is read by the alerts and observation paths (`poultry.ts#poultryAlerts:989`, `#poultryNextActions:1105`, `observe-alerts.ts:4255`). Registration seeds the batch at the 14 h stimulatory point (`poultry.ts:199`), so the agent starts from the productive setting and must actively choose short days.
- No work order or crew capacity is consumed; the tool is directly callable in all three interactive phases.

## Gaps

- **Lighting is free.** `setLayerLightProgram` returns `data.costCents = 0` (`:575`) and posts no ledger entry; the `_clock` parameter (`:535`) is unused. Turning 8 h → 14 h raises output at zero cost, and there is no per-hour or per-night energy charge. This is the prompt's flagged caveat and is unchanged from the prior audit.
- No penalty above the stimulatory point: because `lightFactor` saturates at 14 h, 18 h gives no extra eggs and costs nothing, so the upper bound has no economic meaning.
- House photoperiod is fully controllable and does not consult weather or calendar day length. `lat.md/crops.md#Crop development` makes crop photoperiod a seasonal GDD gate; for layers it is a flat persisted integer. This may be intentional for indoor housing, but it is undocumented as a design choice.
- `hours` falls back to `12` in `numberArg` (`poultry.ts` tool `:202`) even though the schema marks it required; a caller that reaches the handler through a path with no schema validation would silently set 12 h rather than being rejected.

## Fix

- Add a metered nightly light cost keyed by herd/day (e.g. `LIGHT_CENTS_PER_HOUR_PER_HEAD`, posted once per `yearIndex:day` from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` beside `advanceLayerProgramNight`), so 14 h has a real operating cost and 8 h a real saving; publish `lightCostCentsPerDay` in `eggLay`/`flock`.
- Add a bounded high-photoperiod welfare/shell debit above ~16 h, reusing `shellQualityPct`, so the 18 h bound is not a free no-op.
- Document explicitly that indoor house lighting overrides seasonal daylight, and change the `numberArg` fallback to reject a missing `hours` as `VALIDATION_ERROR` rather than defaulting to 12.

## Evidence

source-verified; no runtime probe.
