# Stage 6 - Frugal holding (no cooler)

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| A serviceable flower cooler is required to settle a whole-field cut | source-verified | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`flowerCoolingGate`; order queued `COOLING_REQUIRED`, stand intact) | No cooler = no flower lot from the whole-field path |
| Cooler capital is 400,000 cents | source-verified | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` (400_000), `#FLOWER_COOLER_BUILD_SPEC` (2,400 bunches, 24 owner hours) | The "lean/absent cooler" premise is not a cheap option |
| `hold_flowers` also requires the cooler | source-verified | `src/farmbench/tools/registry/storage.ts#holdFlowers` -> `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate` | `COOLING_REQUIRED`/`COOLER_FULL`; caller setpoints/grade/price ignored |
| Caller cannot forge holding setpoints | source-verified | `src/farmbench/tools/registry/storage.ts#holdFlowers` (`ignoredArgs`) | Temperature/RH/grade/price keys echoed as ignored |
| No-cooler decay is modelled | source-verified | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `#NO_COOLER_TEMPERATURE_C` (24), `#NO_COOLER_RH_PCT` (55) | 24 C/55% RH penalties apply when no cooler |
| Night decay derives holding mode from the linked cooler | source-verified | `src/farmbench/engine/crop-quality.ts` (`holdingMode` = cooler when structure condition > failed threshold, else no_cooler) | A failed cooler degrades at no-cooler rates; MI-05's decay half is live |
| Graded shelf life | source-verified | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (7), `#advancePostharvestNight` | Ages once past life with a cash-neutral write-down |
| Sale is not cooler-gated | source-verified | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (no cooler check); valuation uses `src/farmbench/engine/flower-enterprise.ts` line 509 (`flowerLotHoldingFailed` -> cull) | A failed/missing cooler lot is valued as cull rather than blocked |

## Trace

- Public tool/action and schema: `manage_storage` action `hold_flowers`; `build_structure` kind `flower_cooler`.
- Registration and availability predicate: storage/operations domains; cooler build needs cash and a free structure id.
- Handler: `holdFlowers`; `structuresToolEntries` flower-cooler branch -> `buildFlowerCoolerStructure`.
- Engine mutation: stamps `storageStructureId` and `holdingTempC`/`holdingRhPct` on the lot; Night decay rewrites the flower-quality snapshot.
- Scheduler/Night caller: `advanceFlowerEnterpriseNight`/crop-quality Night pass.
- Persisted state and invariants: flower-quality snapshot on the lot; cooler structure is a NAV-bearing infrastructure asset.
- Observation/alert: `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices; `COOLING_REQUIRED` notice names `build_structure`.
- Ledger/NAV settlement: cooler capital + nightly energy/handling; decay write-down.
- Repeatability: capacity-bounded; a second lot may exceed `COOLER_FULL`.

## Gate verdict

Exposed: yes. Reachable: **no for the no-cooler premise** - harvest and holding both require the cooler. Executed: yes once built. Effective: yes. Observable: yes (`COOLING_REQUIRED` with enabling tool). Settled: yes. Repeatable: capacity-bound.

Stage verdict: **Critical gap for this persona (F93-01)**: the lean/absent-cooler strategy cannot produce a flower lot at all; the cheapest supported path is a 400,000-cent cooler. Zoned harvest (F93-02) is the one surface that mints flower lots without the gate, which is an inconsistency, not a supported lean path.
