# Gate 1 — Triggerable and reachable

A public tool, Night pass or persisted state reaches each damage and recovery action. Evidence class: **source-verified**; runtime not re-probed.

| Id | Damage | Recovery action (registered tool) | Registry file | Persisted recovery state |
|---|---|---|---|---|
| R-BASE | Sound lot/herd | `donate`, `sell_spot`, routine care | community / markets / livestock | receipts, ledger |
| R-WD | Treated animal in withdrawal | `manage_livestock treat` → wait | livestock tools | `treatments[]`, per-head `withdrawalUntilDay` |
| R-HYG | Sprayer residue / contamination | `manage_sprayer clean/rinsate` | sprayer-hygiene.ts | machine residue record, rinsate records, contamination maps |
| R-REP | Machine damage | `repair_machine`, `manage_shop` job | machinery-repair.ts, shop.ts | condition, `outOfService`, `readyTick`, job record |
| R-DRY | Wet grain | `manage_storage dry_batch` | storage.ts | drying batch record, moisture, grade |
| R-REPLANT | Failed stand | `create_planting_work_order` (replant completion) | field-work / work-orders | new stand, field history, planting-day stamp |
| R-CULL | Excess head | `cull_livestock`, `manage_livestock sell` | animal-care / livestock | herd head/value, movement row |
| R-BLOCK | Perennial block | `remove_perennial_block` | perennial-blocks.ts | structure salvage, block history |
| R-DISPOSE | Dead stock | `manage_predation dispose` | predation.ts | disposal method, care task |
| R-RESIDUE | Failed/pass residue | `sample_lot`, `dispose_contaminated_eggs`, `dispose_expired_finished_good` | markets-specialty / species-husbandry / value-added | persisted result, lot removal |
| R-YEAR | Rollover | `end_day`/`sleep` | clock | no reset |

Each recovery action resolves to a registered tool entry (checked by name in `src/farmbench/tools/`). The dead helper exception is `sprayResidueRefusal` (no caller, F11-02), which is therefore not counted as an implemented recovery/refusal.
