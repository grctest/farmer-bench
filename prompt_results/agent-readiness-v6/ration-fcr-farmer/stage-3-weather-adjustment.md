# Stage 3 — Weather adjustment (ration and FCR farmer)

**Stage verdict: Partially functional.** Water/fill/test/treat/thaw/repair tools are registered and thermal reads are live; the bunk/water discipline applied in `herdDiscipline` is a flat health proxy rather than the published `sizeWater` curve. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=water`, `manage_water` | fill/test/treat/thaw/repair, `troughSpaces`, `flowLpm`, `heated` | `manageLivestock` + separate `manage_water` wrapper | water seam and reserve | Night water freeze fraction | shortage notice | source-verified |
| `get_winter_ration` | read | `fieldWorkToolEntries` | `thermalBandsForDay`, `heatIntakeFactor` `livestock-ration.ts` | — | thermal read | source-verified |
| `repair_infrastructure_asset` | asset id | `infrastructureToolEntries` | recovery from failed `water_system` | Night | enabling tool | source-verified |
| `sizeWater` vs `herdDiscipline` | engine helpers | `livestock-ration.ts:410`; `livestock-husbandry.ts:308-318` | published curve is not consumed by discipline | — | — | source-verified |

## Findings raised in this stage

- **RF-07 (Low):** continuous water/bunk sizing is reduced to a flat `+0.5` health penalty in `herdDiscipline` instead of consuming `sizeWater`.
