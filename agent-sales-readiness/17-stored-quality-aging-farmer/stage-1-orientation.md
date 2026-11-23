# Stage 1 — Orientation

Before deciding whether to store, sell or dry, the agent needs to see each stored lot's days in storage, current grade, moisture and the expected degradation curve. The raw read path is healthy — `get_inventory` returns full lot objects including `grade` and `storageQuality` — but the primary `buildObservation` surface carries no inventory or grade slice at all, and the only storage-related opportunity is buried, so the agent is effectively blind unless it knows to call a separate tool and infer the curve itself.

## What works

- `get_inventory` is registered as a phase-`*` read-only tool and returns the full inventory lot array via `optionalPage` (including `id`, `productId`, `quantity`, `unit`, `valueCents`, `grade`, `moisturePct`, `storageQuality`). Source: `src/farmbench/tools/registry/observe.ts:333-356`. The fixed-seed probe confirmed it returns four input lots and `navCents = 21,166,000` before any crop exists. [[lat.md/tool-catalog#Observation and memory]]
- The stored-lot state is genuinely meaningful: `InventoryLotState.storageQuality` carries `storability`, `curingDays`, `storageLossPct`, `storedYearIndex`, `storedDay` (`src/farmbench/engine/state/storage-state.ts:47,65-66`), and the nightly mutation keeps `storageLossPct` accurate (`crop-quality.ts:429-452`).
- The public tool surface exposes the needed read arguments: `input-schema-fallbacks.json` publishes `get_inventory` (`cursor`, `limit`) and the storage/sale tool keys, so a native tool-caller can see and call them; [[lat.md/tool-domains#Schema fallbacks]].
- `get_observation` publishes opportunities, deadlines, notices, work orders and finance/NAV (the probe found it as the first of 395 tools), so an agent has a general decision surface even if the storage-specific slice is missing.

## What is broken or missing for an AI agent

- **No stored-days / grade / degradation in the observation.** The `Observation` interface (`observe.ts:444-607`) has `fields`, `herds`, `apiary`, `ponds`, `workOrders`, `alerts`, `opportunities` but no inventory/lots/grade/moisture/storage-loss slice; `buildObservation` (`:667-707`) maps fields only. The agent cannot see "lot L-042 is 37 stored days, grade US No.2, projected US No.3 at 120 days" in its main briefing.
- **The only storage opportunity is buried.** `PROFIT_OPPORTUNITIES` declares `storage` / "Store and grade root crops" → `store_root_crop` (`profit-opportunities.ts:59-64`), but `opportunityAvailable` has no `storage` case (default `true`, `:404-406`) and `opportunityRelevance` has none either (default `0`, `:520-521`). `buildObservation` slices only the top eight (`observe.ts:1215-1216`, `MAX_OBSERVED_OPPORTUNITIES = 8` at `:45`), so it never surfaces once higher-relevance levers exist — a seed-1 probe confirmed `storage` is absent from the eight published opportunities. There is **no** opportunity for drying grain or selling an aged lot.
- **The raw read requires inference.** `get_inventory` returns `storageQuality.storedDay/storedYearIndex` and `grade`, but nothing computes "expected degradation" for the agent; it must know `grainGradeAfterStorageDays`'s 60/120/240-day thresholds (`crop-quality.ts:817-826`) or the divergent grain ladder (`markets.ts:528-558`) to predict price. Neither is published as a tool.
- No alert fires on grade decay: `buildObservation` alert sources (`observe.ts:885-960,1964-2100`) are work-order/finance/domain alerts, none keyed to `storageQuality.storageLossPct` or a grade downgrade.

## How to fix

- Add an `inventoryLots` slice to `Observation` (`observe.ts:444-607`) populated from `state.inventory` with `id`, `productId`, `grade`, `moisturePct`, `quantity`, `valueCents`, `storedDays` (derived from `storageQuality.storedYearIndex/storedDay`), `storageLossPct`, and a `projectedGrade` computed by the live aging helper.
- Add a `storage_drying` opportunity (tool `manage_storage` / `sell_spot`) with relevance tied to `state.inventory.some(lot => lot.moisturePct > 15.5 || lot.storageQuality...)`, and raise the `storage` opportunity's relevance so it is not eclipsed by the eight-item slice ([[lat.md/agent-readiness]] notes the slice never rotates).
- Publish a read-only `get_lot_grade_outlook(lotId)` tool that returns current grade, stored days, expected grade and the grade-discount cents at the current quote using `qualityAdjustedPriceCents` (`market-sale-paths.ts:61-69`), so the timing decision is observable rather than inferred.

## Evidence

Source-verified: `observe.ts:45,444-607,667-707,885-960,1215-1216,1964-2100`; `tools/registry/observe.ts:333-356`; `profit-opportunities.ts:59-64,309-407,434-522`; `crop-quality.ts:817-826`; `state/storage-state.ts:47,65-66`; `market-sale-paths.ts:61-69`. Probe: seed-1 `get_inventory` returned four input lots with no grade field (pre-harvest). Runtime flakiness per folder README.
