# Stage 1 — Identity and catalog (`skid_loader_blade`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tool/action | `get_machinery_status` (order 43, phase `*`, action `status`) publishes catalog rows and owned machines (`src/farmbench/tools/registry/machinery.ts:694-860`). |
| Registration/availability | One entry in `machineryToolEntries`; `TOOL_REGISTRY` frozen with duplicate-name guard (`registry.ts:578`); `providerVisibleTools` hides only placeholders (`:736-738`); phase `*` admits every phase. |
| Handler | Maps `context.catalog.equipment.machines` into `equipmentCatalog[]` and `state.machinery.machines` into `machines[]` (`:728-855`). |
| Engine mutation / scheduler | None (read-only). |
| State/invariants | Unique machine ids and bounded money fields (`invariants.ts:1084,1271-1279`). |
| Observation/ledger/NAV | Status publishes per-machine condition/hours/attachment; NAV later sums each machine's resale value separately (`scoring.ts:549-550`). |
| Symbols | `catalog/data/equipment.json:466-491`; `catalog/equipment.ts:8-30,177-209,268-289`. |

**Evidence matrix:** distinct T1 `construct` machine, 0-day lead and 180000/90000/4800 prices — **source-verified** (`equipment.json:466-491`: width 2.1, `capabilities: ["construct"]`, `lead_time_days: 0`, matching prices). `EQUIPMENT_OPERATIONS` includes `construct` — **source-verified** (`equipment.ts:28`). `parseEquipmentCatalog` loads it — **source-verified** (`:177-209`). Exposed separately from base loader — **source-verified** (status emits every catalog row and every machine record with own `machineId`/`equipmentId`).

**Finding BLF-05 (Low):** the prompt's "grading and snow" framing has no distinct operation; the catalog row publishes only `construct`, so there is no grading/snow-specific settlement to audit. Fix: add a published operation or correct the prompt/design doc. **Regressions:** positive — catalog row appears once with width 2.1; negative — duplicate id fails `parseEquipmentCatalog` at `equipment.ts:185-187`.
