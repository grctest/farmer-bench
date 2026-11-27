# Stage 1 — Orientation (mixed flower + oilseed sunflower)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, `get_observation`: can the agent distinguish a flower block from a `sunflower` oilseed block, see both price sets, and discover the next enabling tool?

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536` (`get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`); `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:16` | source-verified | Read tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified | Provider-visible. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Read path. |
| Handler | `src/farmbench/engine/varieties.ts#rankVarieties:197`, `#varietiesForCrop:189`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Ranking and observation live. |
| Engine mutation | none (read-only) | source-verified | — |
| Scheduler / Night caller | not applicable | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | — |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717` | source-verified | Alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`; `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents:76` | source-verified | Price sets via catalog/grade. |
| Crop identity | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59` (`sunflower:50`); `src/farmbench/catalog/data/markets/markets.json#channels:3-115` | source-verified | `sunflower` priced on elevator/coop/direct channels; no flower. |

## Positive path

The oilseed block is discoverable: `sunflower` is a closed-union crop (`schemas.ts:50`), `rankVarieties:197`/`varietiesForCrop:189` list sunflower varieties, `get_market_offers` exposes channel prices, and `buildObservation:2280` publishes field state. `floweringHeatYieldFactor:638` prices sunflower flowering heat, so an oilseed flowering-stage view exists.

## Negative / guard path

The flower block is not discoverable: no flower crop id (`schemas.ts:43-59`), no flower variety rows (`varieties.ts:189`), no flower channel in `markets.json:3-115`, and no flower opportunity in `buildObservation:2280`. The agent cannot distinguish "flower block" from "sunflower oilseed block" because only one enterprise is nameable.

## Findings

- **MS-01 (Critical):** no flower crop id — see [findings-and-fixes.md](findings-and-fixes.md).
