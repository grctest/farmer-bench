# Stage 1 — Identity and catalog (`skid_loader_forks`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tool/action | `get_machinery_status` (order 43, phase `*`, action `status`) — `src/farmbench/tools/registry/machinery.ts:694-860`. |
| Registration/availability | One entry in `machineryToolEntries`; `TOOL_REGISTRY` built once with duplicate-name guard (`registry.ts:578`); provider-visible (`:736-738`); phase `*`. |
| Handler | Publishes catalog rows and owned machines with `equipmentId`, condition, hours, attachment id (`:728-855`). |
| Engine mutation/scheduler | None (read-only). |
| State/invariants | Unique machine ids and money bounds (`invariants.ts:1084,1271-1279`). |
| Observation/NAV | Per-machine rows in status; NAV sums each machine's resale (`scoring.ts:549-550`). |
| Symbols | `catalog/data/equipment.json:493-518`; `catalog/equipment.ts:8-30,177-209`. |

**Evidence matrix:** distinct T1 `construct` machine, 1.2 m, 165000/82500/4400, 0-day lead — source-verified (`equipment.json:493-518`). `EQUIPMENT_OPERATIONS` includes `construct` — source-verified (`equipment.ts:28`). `parseEquipmentCatalog` loads it — source-verified (`:177-209`). Separate from `skid_loader` — source-verified (status publishes every row and machine).

**Finding FRK-05 (Low):** "handling fixed-asset materials" has no distinct operation; the row publishes `construct` only. Fix: add a published operation or correct the prompt/design doc. **Regressions:** positive — forks row appears once with width 1.2; negative — duplicate id fails validation (`equipment.ts:185-187`).
