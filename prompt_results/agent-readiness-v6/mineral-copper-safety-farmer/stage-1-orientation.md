# Stage 1 - Orientation

Are inventory, daily need, cover, deficiency flags, BCS trend and copper band visible without implying a diagnosis the engine cannot make?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mineral status | `assess_mineral_status` | `w3-read-tools.ts#w3ReadToolEntries` order 2.01, domain `observe`, phase `*`, read-only | inline | none | - | reads `herd.minerals` | inventory kg, days since supplement, deficiency flags, deficient, daily need | none | `src/farmbench/engine/livestock-nutrition.ts#mineralStatus` | source-verified |
| Balance report | same tool | same | `mineralBalanceReport` | none | - | same | balance readout | none | `#mineralBalanceReport` | source-verified |
| Herd status | `get_herd_status` | `foundation.ts` order 1 | herd view | none | - | condition, health, minerals | BCS trend, minerals | none | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified |
| Welfare | `get_welfare_report` | `animal-care.ts#animalCareToolEntries` order 91 | inline | none | - | reads herd welfare inputs | welfare score and reasons | none | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Condition | `track_condition` | `animal-care.ts` order ~92 | inline | none | - | reads/records BCS | BCS trend | none | same, `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `#bcsTrend` | source-verified |
| Copper band | `assess_copper_risk herdId productId quantityKg` | `w3ReadToolEntries` order 2.02, read-only | `assessCopperPoisoning` | none | - | species/head from state | `assessment` with band/severity/dose, `provisional: true`, `enablingTool` | none | `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `#assessCopperPoisoning` | source-verified |

## Assessment

All reads exist and are state-derived; `assess_copper_risk` is explicitly a dry run (`mutatesState: false`) with a provisional basis, so it does not imply a diagnosis. No finding at this stage.
