# Stage 6 — Bunch grading and cooling

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `build_postharvest_line`, `process_harvest_lot`, `manage_storage action=hold_flowers` registered | `src/farmbench/tools/registry/storage.ts:1853-1854` |
| Reachable | Partial | `hold_flowers` requires a serviceable flower cooler | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Executed | Pass | `holdFlowers` writes setpoints; capacity gate enforced | `src/farmbench/tools/registry/storage.ts#holdFlowers:1283-1391` |
| Effective | Pass | flower_grading line handles bunch lots; grade from persisted quality | `src/farmbench/engine/postharvest.ts:482-586` |
| Observable/recoverable | Pass | `COOLING_REQUIRED` / `COOLER_FULL` with enabling tool | `src/farmbench/engine/infrastructure-assets.ts:358-359` |
| Settled/durable | Partial | Night decay derives holding mode from structure, not a persisted field | `src/farmbench/engine/crop-quality.ts:1259-1320` |
| Repeatable/economical | Not verifiable | 400,000c cooler capital vs provisional bunch price | `src/farmbench/engine/infrastructure-assets.ts:344-362` |

## Trace
- **Tool/schema:** postharvest line args; storage action `hold_flowers` with `lotId`; caller temp/RH/grade/price are ignored.
- **Registration/availability:** `hold_flowers` is provider-visible and aliased to `hold_produce` for enabling prompts (`src/farmbench/engine/enabling-tool-aliases.ts:4`).
- **Handler:** `holdFlowers`.
- **Engine mutation:** sets `storageStructureId`, `holdingTempC`, `holdingRhPct`, stored day/year on `storageQuality`.
- **Scheduler/Night caller:** `advancePostharvestNight` / Night flower-decay pass.
- **Persisted state/invariants:** `flowerQuality`, `lastFlowerDecayOrdinal`, `storageLossPct` validated (`invariants-sensing-marketing-water.ts:626`).
- **Observation/alert:** storage status readout; zone observability reports flower grade/vase life (`zone-observability.ts:612-640`).
- **Ledger/NAV:** cooler construction posts once; Night energy/handling post (`FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY`).
- **Source symbol:** `src/farmbench/tools/registry/storage.ts#holdFlowers`.

## Stage verdict
**Partially functional.** Grading and cooler holding are implemented, but holding requires a cooler (no lean option), and `holdingMode` is not persisted (re-derived at Night). Findings FF-03, FF-04.
