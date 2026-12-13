# Stage 4 — Holding temperature and relative humidity

**Result: Functional for persisted setpoints and the hold gate**; the setpoints are engine-fixed and there is no warm-hold correction action (FC-L2).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Published setpoints | 3.5 °C / 92.5% RH in `FLOWER_COOLER_BUILD_SPEC` | `src/farmbench/engine/infrastructure-assets.ts:372-382` | source-verified |
| Persisted on the structure | `holdingTempC`/`holdingRhPct` written at build | `src/farmbench/engine/infrastructure-assets.ts:640-641` | source-verified |
| Persisted on the lot | `holdFlowers` stamps `storageQuality.holdingTempC`/`holdingRhPct`, `handlingClass`, stored year/day | `src/farmbench/tools/registry/storage.ts:1830-1855` | source-verified |
| Caller cannot set setpoints | `holdingTempC`, `temperatureC`, `holdingRhPct`, `relativeHumidityPct`, `grade`, `priceCents` are echoed in `ignoredArgs` | `src/farmbench/tools/registry/storage.ts:1806-1818` | source-verified |
| Entry gate | holding moves bunches only through `flowerCoolingGate` + capacity | `src/farmbench/tools/registry/storage.ts:1785-1799` | source-verified |
| Visible hold | `get_storage_status`/observation publish holding setpoints and the stored record | `src/farmbench/tools/registry/storage.ts:2384-...`; `src/farmbench/engine/observe-views.ts:637-652` | source-verified |
| Not grain/root logic | the flower branch uses the ornamental handling class and vase-life decay, not grain moisture or root-cellaring | `src/farmbench/engine/crop-quality.ts:1225-1290` | source-verified |
| Correction action | none: no tool can change the cooler's setpoints; the only recovery from a non-serviceable cooler is `repair_structure`/`repair_infrastructure_asset` | `src/farmbench/tools/registry/infrastructure.ts:271-386`; `structures.ts` (no setpoint action) | source-verified |

## Finding FC-L2 (Low) — the "set and correct a hold" loop is not modellable

The agent cannot set or adjust holding temperature/RH: `holdFlowers` writes the fixed build-spec values and ignores caller values. A "warmer-than-target hold" can only arise when the cooler is missing/failed (then `advanceFlowerQuality` uses the 24 °C / 55% no-cooler mode), and the only correction is repair. That is a coherent minimal model, but the prompt's "see and correct a warmer-than-target hold" action does not exist. Fix: if warm-hold control is intended, add a bounded cooler setpoint action with a cost and a persisted record; otherwise document that setpoints are fixed and repair is the only correction. Regression: a setpoint action changes the persisted hold and the decay input; without it, the values stay 3.5/92.5.
