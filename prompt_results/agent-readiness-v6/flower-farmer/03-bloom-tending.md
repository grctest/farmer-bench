# Stage 3 - Bloom and tending

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** GDD staging, the flowering fraction and the flower heat rule are live, and scouting, spraying, irrigation, greenhouse and beneficial releases all reach the same agronomy quality path with label/REI and work-window gates.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | stage from GDD | - | `stageForGdd` | stage | agronomy tick | stand stage | - | - | `src/farmbench/engine/phenology.ts#stageForGdd` | source-verified |
| Effective | flowering fraction | `FLOWERING_GDD_FRACTION` | - | stage `flowering` | agronomy | - | - | - | `phenology.ts#FLOWERING_GDD_FRACTION` | source-verified |
| Effective | flower heat rule | - | `floweringHeatGroup` | grade input | agronomy | hot days | - | quality | `crop-zones.ts:1758-1794`; `timing-curves.ts:682-695` | source-verified |
| Exposed | `scout_field` | field_work, M/A/E | field entry | scouting record | booking gate reads it | scouting history | pest profile | - | `tools/registry/field-work.ts:698` | source-verified |
| Exposed | `spray_field` | M/A/E | `createSprayWorkOrder` | order | scheduler | REI/carryover | label warnings | cost | `tools/registry/field-work.ts:369`; `crop-operations.ts#applySprayWorkOrder` | source-verified |
| Exposed | `irrigate_field` | M/A/E | water entry | water | scheduler | soil water | - | cost | `tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| Exposed | `manage_greenhouse` | `tools/registry/greenhouse.ts:44` | greenhouse handler | climate | Night energy | greenhouse seam | - | energy | `tools/registry/greenhouse.ts:44` | source-verified |
| Exposed | `release_beneficials` | order 24.x, field_work | beneficial handler | release record | - | `beneficials` | - | cost | `tools/registry/field-work.ts:1723`; `engine/beneficials.ts` | source-verified |
| Reachable | weather window | - | `workWindowGate` | refuses closed spray | field_work entry | cached window | `WORK_WINDOW_CLOSED` + enabling tool | - | `engine/work-windows.ts#workWindowGate` | source-verified |

## Trace

- The stand advances by thermal time through `stageForGdd`, with `flowering` reached at the published `FLOWERING_GDD_FRACTION` of the crop's maturity target (`phenology.ts`).
- `floweringHeatGroup` now returns a flower group for both flower ids and reads their `FLOWERING_HEAT_RULES` rows (`crop-zones.ts:1790-1792`; `timing-curves.ts:682-695`), so hot bloom days lower the grade through the same calibrated path as other crops. Prior AUD-02's first half is resolved at these symbols.
- `scout_field` records scouting that the spray booking gate reads; `spray_field` enforces label/REI and persists chemical state; irrigation settles soil water; greenhouse climate runs with a Night energy charge; beneficial releases persist on the field.
- The field-work entry refuses a closed spray/harvest window with `WORK_WINDOW_CLOSED`, reason codes and an enabling tool (`work-windows.ts#workWindowGate`).

No new High finding; the heat-rule gap is resolved rather than open.
