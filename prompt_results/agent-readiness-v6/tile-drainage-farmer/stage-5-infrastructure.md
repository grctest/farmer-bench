# Stage 5 - Infrastructure

Trace `register_infrastructure_asset`, `inspect_infrastructure_asset`, and `repair_infrastructure_asset` for ditches, culverts, lanes, and entrances, including seeded Night failures and field-work blocking.

Verdict: **Functional** (source-verified; spot-checked).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Three tools registered in `src/farmbench/tools/registry/infrastructure.ts` (`register :136`, `inspect :234`, `repair :274`), plus `get_infrastructure_status :391`; `protect_flood_assets :818`. | source-verified |
| Kinds | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` includes `ditch`, `culvert`, `lane`, `field_entrance` (`infrastructure-assets.ts:161-175`). | source-verified |
| Reachable | Registration validates kind and ids (`:745`); repair requires a degraded/failed asset and cash. | source-verified |
| Executed | `advanceInfrastructureNight` (`:3217-...`) draws seeded failures on overdue assets on the `machinery` stream keyed by year/asset/day, marks `failed`, stamps year/day and posts notices. Inspect and repair restore condition and re-apply service derates through `applyInfrastructureServiceDerates` (`:767`, `:949`, `:986`, `:1041`, `:1124`, `:1418`, `:1923`). | source-verified |
| Effective | The derate reaches fields through `field.drainage.assetServiceFactor`, which `effectiveDrainageCoefficientMmPerDay` multiplies (`src/farmbench/engine/tile-drainage.ts:198-205`, checked by invariants `invariants-extra.ts:2107-2125`). `infrastructureBlocksField` (`infrastructure-assets.ts:1249-...`) blocks field work on a failed access asset. | source-verified |
| Observable | Status lists assets, condition, due day, failed state and enabling tools; Night failures write notices. | source-verified |
| Durable | Assets persist in `extendedSystems.infrastructure.assets` with unique ids validated by `assertInfrastructureState`. | source-verified |

## Trace

- Night: overdue + uninspected asset -> risk from condition and overdue days (cap 0.9) -> seeded draw -> failure, notice, derate.
- Repair: engine-quoted cost -> ledger -> condition restored -> derate recomputed.
- Blocking: a failed lane/entrance stops field operations until repaired, giving the drainage persona a real recovery loop.
