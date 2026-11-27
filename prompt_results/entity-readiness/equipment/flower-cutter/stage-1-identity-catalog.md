# Stage 1 — Identity, catalog and discovery (`flower_cutter`)

**Stage verdict: Functional; the prompt's "entry absent" premise is stale (FC-02).**

## Full trace

| Gate | Evidence |
|---|---|
| Tool/action | `get_machinery_status` (order 43, phase `*`) publishes catalog rows (`registry/machinery.ts:728-742`); `start_work_order` is the scheduling entry. |
| Registration | `EQUIPMENT_OPERATIONS` includes `cut_flowers` (`catalog/equipment.ts:29`); `parseEquipmentCatalog` validates the row and the implement/tractor chain (`:177-209,247-266`). |
| Availability | T1 row; `machineTierAllowedFor` passes (`equipment-acquisition.ts:38-50`). |
| Handler/engine | `get_machinery_status` maps catalog rows with `capabilities`, `cropScope`, `powerRequirementHp` and prices. |
| Scheduler/Night | Not applicable to identity. |
| State/invariants | One row per machine id (`equipment.ts:185-187`); tractor orphan check (`:247-266`). |
| Observation/NAV | Catalog row disclosed by status. |
| Symbols | `catalog/data/equipment.json:740-766`; `catalog/equipment.ts:8-30,177-209`; `tools/registry/machinery.ts:694-860`. |

## Evidence matrix

| Prompt claim | Evidence class | Result |
|---|---|---|
| `flower_cutter` entry absent → Critical | **source-verified refutation** | Entry exists at `equipment.json:740-766`. Do not assert the absence finding. |
| Display name "Flower cutting implement / crew cutter" | source-verified | Actual `name: "Flower cutting bar and bunching wagon"` (`:742`) — FC-02. |
| Operations `cut_flowers`, `cut_stems` | source-verified | Actual `capabilities: ["harvest", "cut_flowers"]` (`:758`); no `cut_stems` symbol — FC-02. |
| `crop_scope` exactly `[cut_flowers, sunflower_flowers]`, not generic | source-verified | `equipment.json:759`; `isFlowerCropId` rejects oilseed `sunflower` (`flower-contract.ts`). |
| Class/hp/width/rate/price triplet are real literals | source-verified | `kind: mower`, `required_power_hp: 55`, `working_width_m: 2.4`, `acres_per_hour: 2.5`, 850000/450000/19000, `lead_time_days: 7` (`:743-764`). |
| `machineryToolEntries` publishes it provider-visible with matching schema, no shadow registration | source-verified | Catalog rows published by the single status entry; no flower-specific duplicate tool registration found. |

**Findings:** FC-01 (op not schedulable under its own name), FC-02 (premise drift). **Regressions:** positive — catalog row appears once with exact scope; negative — oilseed `sunflower` is not in `crop_scope` and is refused by `isFlowerCropId`.
