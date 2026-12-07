# Stage 2 — Threshold

Does `siloHeatingRisk` apply the shared grain threshold and the lower oilseed
threshold from state?

## Evidence matrix

| Item | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Grain gate constants | Yes | `src/farmbench/engine/storage-logistics.ts:998-1002` | source-verified |
| Oilseed gate constants | Yes | `storage-logistics.ts:1011-1015` | source-verified |
| Predicate selects gate by oilseed | Yes | `storage-logistics.ts:1033-1040` | source-verified |
| Night pass passes oilseed flag | Yes | `src/farmbench/engine/market-system.ts:553-558` | source-verified |
| Readout passes oilseed flag | Yes | `src/farmbench/engine/drying.ts:1356,1372` | source-verified |
| Combustion contagion passes oilseed flag | Yes | `src/farmbench/engine/infrastructure-assets.ts:2804-2809` | source-verified |

## Per-stage trace

- **Tool/schema:** engine helper.
- **Registration/availability:** exported from public engine barrel
  (`public/engine.ts:816-817`).
- **Handler:** `siloHeatingRisk` (`storage-logistics.ts:1018`).
- **Engine mutation:** pure predicate.
- **Scheduler/Night caller:** market-system, infrastructure-assets.
- **Persisted state/invariants:** inputs validated (throws on out-of-range).
- **Observation/alert:** readout uses the same helper.
- **Ledger/NAV:** none.
- **Source symbol:** `siloHeatingRisk` (`storage-logistics.ts:1018`).
- **Evidence class:** source-verified.

## Assessment

Fully functional. Both grain and oilseed gates are applied from lot handling
class in every live caller. The prompt's "readout uses grain gate for oilseed"
caveat is stale: oilseed is passed at `drying.ts:1372`.
