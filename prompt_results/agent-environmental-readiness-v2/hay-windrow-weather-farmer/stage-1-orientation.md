# Stage 1 - Orientation

Do status tools expose seeded cuts, windrow moisture, storage lots and capacity, and the feed
budget before a cut is chosen?

## Public surface

| Tool / read | Location | Phase |
| --- | --- | --- |
| `manage_forage action=status` | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (order 24.85) | `M/A/E` |
| `manage_forage action=budget` | same | `M/A/E` |
| `get_storage_status` (forage intake readout) | `src/farmbench/tools/registry/storage.ts#storageIntakeRuleReadout` | `*` |
| Observation `forage` slice | `src/farmbench/engine/observe.ts#v6ObservationViews` (forage block) | every round |
| Observation alerts | `src/farmbench/engine/observe-views.ts` (`...forageAlerts(state)`) | every round |

## What the design docs promise

`lat.md/crops.md#Forage enterprise` says the seam turns standing hay into weather-driven
windrows, baled lots with provenance and a home-grown feed budget, and that `forageAlerts`
feeds `buildObservation`. `lat.md/weather.md#Forecasts` says forecasts carry intervals and
confidence so agents can plan under uncertainty.

## Source trace

- `status` returns windrows with `moisturePct`, `qualityPct`, `rainHits`, `status`, target /
  safe / cut bands, `moistureBandReason` and `cureAdvice`; lots with `quantityKg`,
  `moisturePct`, `qualityPct`, `combustionRiskPct`, `testedRfv`; pending tests; `availableKg`;
  `coverDays`; emergency lots; the budget and its closure; alert ids; crop/storage bands; and
  a 3-day `cutWindow` (`registry-work-order-forage.ts#forageToolEntries`).
- Storage capacity per kind is readable through `storageIntakeRuleReadout`
  (`src/farmbench/tools/registry/storage.ts#storageIntakeRuleReadout`), which projects the
  same `FORAGE_STORAGE_CAPACITY_KG` the baler enforces.
- The observation publishes eligible crops, storage bands, active field count, early-cut
  premium, current price factor and the same `cutWindow` (`observe.ts#v6ObservationViews`).
- `forageAlerts` (`src/farmbench/engine/forage.ts#forageAlerts`) publishes ready-to-bale,
  rain-hit, combustion-risk and budget-shortfall alerts; the observation tail appends them
  verbatim.

## What works

- Orientation is genuinely state-derived: windrow moisture is the persisted record value,
  lots are the provenance records with their current `quantityKg`, and capacity is the same
  constant the bale gate enforces. No caller argument can set any of it.
- The feed budget read is complete: `forageBudgetClosure` reports head-day cover, hay/silage
  shortfall in kg and the nominal purchase cost, and the same numbers drive the Night
  auto-purchase.
- Storage occupancy is visible before a cut through `get_storage_status`, and the bale refusal
  itself carries `requiredKg`, `availableKg` and a `nextStorage` hint.

## What is broken or missing for an AI agent

1. **End-of-season crash (High).** In `manage_forage action=status` the 3-day forecast is
   `[0, 1, 2].map(offset => dailyWeather(seed, state.clock.day + offset))`
   (`registry-work-order-forage.ts`). `dailyWeather` throws `RangeError` when `day > 365`
   (`src/farmbench/engine/weather.ts#dailyWeather`). On day 364 (`364+2=366`) and day 365 the
   whole status action is rejected as `HARNESS_ERROR` (the dispatcher classifies an escaping
   `RangeError` as a harness fault, `src/farmbench/tools/tool-codes.ts#classifyToolError`).
   The same expression exists in the observation forage slice, so `get_observation` fails on
   the final two days of the scored year.
2. **Coverage numbers with two bases (Low).** `coverDays` counts only provenance lots
   (`availableForageKg`) while `budgetClosure.coverHeadDays` counts every `hay`/`silage`
   inventory lot (`forageBudgetClosure`). Both appear in one status document with no label
   saying they disagree by design.
3. **No enabling tool on forage alerts (Low).** `forageAlerts` returns only
   `id/kind/message/severity`, although `AlertObservation` supports `enablingTool` and
   `data`. A combustion alert tells the agent to "inspect with manage_forage status or
   sell_forage" only in prose.
4. **Cut window hidden until a windrow exists (Low).** `status` computes `cutWindow` only when
   `activeFields.length > 0`; the pre-cut orientation the stage asks for is absent from the
   tool (the observation still publishes it).

## How to fix

- Clamp/wrap the forecast days: `const target = state.clock.day + offset; dailyWeather(seed, target > 365 ? target - 365 : target)` in both `registry-work-order-forage.ts` and the observation slice, or route through `weatherForRunDay` with a clamped day.
- Label the two coverage numbers (`coverDays` "home-grown lots only",
  `budgetClosure.coverHeadDays` "all hay/silage inventory"), or make both read one basis.
- Add `enablingTool: 'manage_forage'` (and the lot id in `data`) to combustion and cover
  alerts.
- Compute `cutWindow` unconditionally in the status action.
