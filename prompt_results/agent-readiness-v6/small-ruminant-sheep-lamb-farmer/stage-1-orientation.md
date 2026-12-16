# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: due dates, care reasons, BCS, pasture/feed cover, predator risk and enabling tools are visible.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Herd reads | `get_herd_status` via `foundationToolEntries`; herd detail projection `HerdDetailView` (`src/farmbench/engine/observe.ts#HerdDetailView`) built by `herdDetailView` (`observe-views.ts#herdDetailView`) | source-verified |
| Care status | `careStatus` (`src/farmbench/engine/care.ts#careStatus`) publishes feed/water/bedding/vet ages and neglect reasons; surfaced by `get_herd_status` | source-verified |
| Species status | `get_species_status` from `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` (`:21`) | source-verified |
| Welfare | `welfareBand`/`welfareIndex` (`src/farmbench/engine/livestock-welfare.ts`) into the herd view | source-verified |
| Predation | `manage_predation` `status` action; `predationRecoveryPath` (`src/farmbench/engine/predation.ts:548`) names disposal, protection, hygiene, treatment, paid restock | source-verified |
| BCS | `bodyConditionScore` / `bcsTrend` (`src/farmbench/engine/livestock-depth.ts`) | source-verified |
| Feed/pasture cover | `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts`) and `grazingReserveView` (`housing-grazing.ts`) | source-verified |
| Observation | `buildObservation` publishes alerts, deadlines, opportunities; `get_profit_levers` publishes the lever catalog | source-verified |
| Enabling tools | `noticeEnablingTool` normalizes every hint against the live registry | source-verified |

## Gate results

Exposed, reachable, executed and observable all pass for the read-only orientation surface; nothing here mutates state, so settlement and durability reduce to canonical omission of absent seams.

No findings at this stage.
