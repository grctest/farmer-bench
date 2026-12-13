# Stage 1 - Orientation

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Fields and field status are readable | source-verified | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_fields`), `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`get_field_status`) | Registered, phase `'*'` |
| Variety ranking is readable and flower-aware | source-verified | `src/farmbench/engine/varieties.ts#varietiesForCrop`, `#rankVarieties`; `src/farmbench/catalog/data/varieties/varieties.json` | Four flower variety rows resolve; MX-04 confirmed resolved |
| Market offers readable | source-verified | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | Registered |
| Observation readable | source-verified | `src/farmbench/engine/observe.ts#buildObservation` | Aggregates fields, markets, finance |
| Flower vs oilseed distinguishable | source-verified | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `src/farmbench/engine/flower-contract.ts#isFlowerCropId` | Flower set is exactly two ids; oilseed `sunflower` excluded |
| Both price sets visible | source-verified | `src/farmbench/catalog/data/crops/sunflower.json` (lb price), `cut_flowers.json` (bunch), `markets.json` channel crop_ids | Per-crop quote units differ and channels are crop-scoped |
| Next enabling tool disclosed | source-visible | observation alerts | Alerts name enabling tools |

## Trace

- Public tool/action + schema: `get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, `get_observation`.
- Registration/availability: observe/markets groups; all reads phase-free.
- Handler: read-only projections. Engine mutation: none.
- Scheduler/Night: n/a. Persisted state: reads fields and market state.
- Observation/alert: `buildObservation`. Ledger/NAV: none. Repeatability: idempotent.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: read-only. Effective: yes. Observable: yes. Settled: n/a. Repeatable: yes.

Stage verdict: fully functional (source-verified).
