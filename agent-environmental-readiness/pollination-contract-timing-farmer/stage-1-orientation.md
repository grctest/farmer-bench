# Stage 1 — Orientation

Before accepting a rental, the agent needs to see offer windows, crop bloom stages, and whether the two overlap. The read surface is partially healthy: `get_field_status` publishes the real GDD-derived crop stage and `manage_bees offers`/`inspect_contracts` publish the real rental window. But nothing joins them, and no view exposes settlement risk, so a text-only agent must manually cross-reference two tools and cannot be warned that its timing assumption is false.

## What works

- `get_field_status` is served from `buildObservation`; each `FieldObservation` carries `id`, `acres`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, and crop `id`/`stage`. The stage is written from `field.cropStand.stage` at `src/farmbench/engine/observe.ts:685`; the shape is at `:173-187` and the tool group is `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`. The stage itself is computed by `stageForGdd` (`src/farmbench/engine/phenology.ts:211-225`) in `advanceCropStandTick` (`:294`), with `flowering` at GDD fraction `[0.5, 0.7)` (`:222`). [[lat.md/crops#Crop development]] [[lat.md/tools#Observations]]
- `manage_bees action=offers` returns the real offer object, including `startDay`/`endDay`, `feeCentsPerHive`, `maxHives`, and `offerId`, from `manageApiaryContracts` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:95-120` → `nextPollinationOffer` at `:24-77`).
- `manage_bees action=inspect_contracts` returns the full `state.apiaryContracts` array, whose `ApiaryPollinationContract` interface (`src/farmbench/engine/bees.ts:123-137`) includes `startDay`, `endDay`, `colonyIds`, `status`, and (once settled) `settlementCents`/`fulfilledColonies`. `manage_bees action=inspect` lists colonies with condition (`registry-livestock-bees.ts:35-55`).
- `get_observation` includes an `apiary` slice only when hives exist (`src/farmbench/engine/observe.ts:1249`), built at `:749-763` with health, population, honey, mites, queen status, feed ETA, buyer standing, placement and `inBloom`.
- `apiaryAlerts` (`src/farmbench/engine/bees.ts:512-592`) contributes an `apiary:bloom` notice when no calibrated bloom window is active (`:525-532`), and is folded into `buildObservation` at `observe.ts:959`. [[lat.md/livestock#Apiary]]
- All required argument keys are reachable: `offerId`, `hiveCount`, `fieldId`, `site`, `standPlanId` are in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`, specifically `:119,154,155,156,171`) and appear in the generated `manage_bees` schema (`docs/reference/tools/apiary.json:113,141,198,274`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No window-vs-bloom view and no settlement-risk signal.** `buildObservation` has no `apiaryContracts` slice. Its contract deadline loop reads only `state.market?.contracts` (forward-marketing contracts) at `observe.ts:1711-1734`; there is no apiary offer deadline, no `startDay`/`endDay` vs `cropStand.stage` comparison, and no "aligned/misaligned" or "expected settlement" field anywhere in the observation.
- **`inBloom` is a decoy.** `ApiaryObservation.inBloom` (`observe.ts:762`) calls `apiaryBloomActive(clock.day)` (`bees.ts:390-400`), which tests a static `APIARY_BLOOM_CALENDAR` of calendar-day windows, *not* the field's `cropStand.stage`. An agent can be told "in bloom" while its target field is in `vegetative`, and vice versa.
- **The underlying bloom helpers are static.** `bloomBonusForField` (`src/farmbench/engine/apiary-quality.ts:419-458`) keys off a static `BLOOM_CROPS` id list plus `hasStand === true` (`:439-449`) and never reads `stage`; it only scales honey nectar (consumed at `bees.ts:720-743`). Neither bloom helper influences contract settlement.
- **No enabling guidance toward contracts.** `visibleProfitOpportunities` advertises bees only as "Manage hives and sell honey" with `tool: 'manage_bees'` (`src/farmbench/engine/profit-opportunities.ts:138-143`); pollination rentals are not listed as a profit lever.
- **No runtime confirmation available.** Dispatcher probes are blocked by injected EIO (see folder README); all statements above are source-verified.

## How to fix

- Add a `pollinationContracts` slice to `Observation` (`observe.ts` near `:507-508`) carrying each accepted contract's `startDay`/`endDay`, colony ids, fee, and a computed `bloomOverlap` derived from the referenced field's `cropStand.stage` + GDD trajectory. Add offers (window, fee, `maxHives`) so an agent can plan without a second tool call.
- Replace or supplement `inBloom` with a field-linked `bloomingFieldIds` derived from `cropStand.stage === 'flowering'` via `stageForGdd`; keep the calendar `apiaryBloomActive` only for honey nectar advice and label it accordingly.
- Add `settlementRisk` / `expectedSettlementCents` to the contract view and a `bloomMismatch` alert with `enablingTool: 'manage_bees'` and the exact `accept_contract` / `plan_move` arguments, so the agent can perceive the (currently absent) timing decision. [[lat.md/tools#Observations]]

## Evidence

Source-verified: `observe.ts:173-187,685,749-763,959,1249,1711-1734`; `phenology.ts:6-13,211-225,294`; `registry-apiary-contracts.ts:24-77,95-120`; `bees.ts:123-137,390-400,512-592`; `apiary-quality.ts:419-458`; `input-schema-fallbacks.ts:115-237`; `docs/reference/tools/apiary.json:113,141,198,274`; `profit-opportunities.ts:138-143`.
