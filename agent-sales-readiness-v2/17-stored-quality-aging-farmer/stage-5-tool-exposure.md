# Stage 5 — Tool exposure

The agent must be able to invoke storage and drying tools through the public dispatcher with expressible arguments. `manage_storage` is registered and its fallback schema includes the arguments the handler reads, so this stage is largely working.

## What works

- `storageToolEntries` registers `manage_storage` (`tools/registry/storage.ts:231`), `store_grain` (`:1033`) and `store_root_crop` (`:1316`); the group is assembled into the canonical registry by `listTools`/`toolsForPhase` (`registry.ts:458`) and documented in [[lat.md/tool-catalog#Markets and logistics]].
- `manage_storage` handler branches are explicit: `prep_bin` (`:240`), `enter_bin` (`:382`), `dry_batch`/`dry` (`:395`), `aerate` (`:629`), `move` (`:659`).
- The fallback schema for `manage_storage` includes `action`, `lotId`/`lot_id`, `targetMoisturePct`, `rateCentsPerBu`, `availableHours`, `dryingTempC`, `capacityBuPerHour` and `fuelLitresPerBu` (`input-schema-fallbacks.json`), and `toolArgSchema` types them (`input-schema-fallbacks.ts`, `ALL_TOOL_ARG_KEYS:336`). [[lat.md/tool-domains#Schema fallbacks]]
- Phase gating is applied to every entry via `isToolAvailableInPhase` (`registry-types.ts`), and `dry_run` wrapping is limited to machinery/labor/markets/finance domains (`registry.ts#DRY_RUN_DOMAINS`).

## What is broken or missing for an AI agent

- The `dry_batch` action name is a *string literal inside `manage_storage`*, not a standalone tool; the schema fallback exposes `action` as a free-form string, so a caller must know the literal from prose/documentation (`markets-tool-sell-spot.ts:327-342` supplies the hint only after rejection).
- `get_nav` and `get_market_prices` are not present in the fallback key map, so a native caller may not be able to pass `lotId` to a read that would confirm the regrade.
- `sell_spot`'s fallback schema still advertises `priceCents` even though the handler rejects it (`CALLER_PRICING_IGNORED`); harmless but confusing.

## How to fix

Publish the `manage_storage` action enumeration as typed enum values in the tool schema and add locked read tools (`get_nav`, `get_market_prices`) to the fallback map.

## Evidence

- `src/farmbench/tools/registry/storage.ts:231,240,382,395,629,659,1033,1316`; `tools/registry.ts:458`; `tools/input-schema-fallbacks.ts:336` and `input-schema-fallbacks.json`.
- Probe unavailable (F-07). [[lat.md/tool-domains#Registry groups]]
