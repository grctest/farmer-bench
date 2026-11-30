# Stage 2: Installation — tile-drainage-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Single `install_tile` with `fieldId`/`field_id` aliases | source-verified |
| Reachable | Frozen-ground + cash gates, `*` registry phase vs dispatcher mutation lock | source-verified |
| Executed | Dispatcher routes to handler posting catalog-derived cost | source-verified |
| Effective | Persisted drainage record via `installTile` | source-verified |
| Observable | Cost/design disclosed | source-verified |
| Settled | Double-entry ledger | source-verified |
| Repeatable | Unique design; bounds validated | source-verified |

## Trace (source-verified)

`installTile` persists a bounded design validated against `TILE_DESIGN_BOUNDS`; cost is catalog-derived and posted once. Guard paths (frozen ground, insufficient cash) fail safely.

## Positive path

A bounded tile design charges once and persists drainage state.

## Negative / guard path

An out-of-bounds design or frozen ground is refused without charge.

## Exact source symbols

- `engine/tile-drainage.ts#installTile#TILE_DESIGN_BOUNDS`
- `tools/registry/field-work.ts#fieldWorkToolEntries`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
