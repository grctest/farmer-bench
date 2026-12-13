# Stage 2 - Wait-or-go

Goal: compare `plant_field` and `harvest_field` (`*`, mutation blocked at Night), `spray_field` (`M/A/E`) and `start_work_order` (`M/A/E`); default refusal/pause on untrafficable ground, the explicit `trafficOverride:true` path, extra mud wear/fuel, and `activate_work_order`/resume recovery; do not assume every operation shares one gate.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Plant traffic gate | `src/farmbench/tools/registry/field-work.ts:191-205` reads `trafficOverride || field.trafficable` | source-verified |
| Harvest traffic gate | `src/farmbench/tools/registry-work-order-harvest.ts:300`, `:687` reads `field.trafficable` | source-verified |
| Operation work-order gate | `src/farmbench/tools/registry-work-orders.ts:656` passes `isTrafficable(field.soil) || trafficOverride` to `workWindowGateForOrder` - raw soil, ignoring tile reopening and the persisted flag (F-CT-01) | source-verified |
| Work-window gate | `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` (`:340-354`) -> `#workWindowGate`, code `TRAFFICABILITY` with `install_tile`/`manage_work_windows` enabling | source-verified |
| Scheduler pause | `scheduler/index.ts:629`, `:966`, `:1236`, `:1725`, `:1804` read `field.trafficable` plus `trafficOverrideFor(order)` (`:613-616`) | source-verified |
| Override pricing | `scheduler/index.ts:2477-2490` charges extra mud wear/fuel when overridden | source-verified |
| Override prerequisite | no capability, certification or machine-class check anywhere; no seeded variance (search finds no flotation/mud capability) (F-CT-02) | source-verified |
| Resume recovery | paused orders carry resume conditions (`src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `#resumeConditionsMet`); `activate_work_order` re-validates | source-verified |
| Phase gates | `plant_field`/`harvest_field` phase `*` with Night mutation blocked; `spray_field`/`start_work_order` `M/A/E` | source-verified |
| Rejected work is non-destructive | refusal returns the original state | source-verified |

## Trace

Order creator -> trafficability check (one of three truths) -> work-window gate -> scheduler bind/pause -> override pricing or resume. The wait decision is real, but the truth depends on the entry point (F-CT-01), and the go decision under override has no physical prerequisite (F-CT-02).

## Verdict

Partially functional (source-verified).
