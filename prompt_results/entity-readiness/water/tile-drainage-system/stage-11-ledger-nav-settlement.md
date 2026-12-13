# Stage 11: Ledger, NAV and settlement

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Flow | Symbol | Posting | file:line | Evidence |
|---|---|---|---|---|
| Installation | `install_tile` | structures debit / cash credit once, acres x 95,000 | `src/farmbench/tools/registry/field-work.ts:1463-1482` | source-verified |
| Annual maintenance | `advanceDrainageNight` | utilities / cash, tile 250 c/ac + waterway 1,200 c/ac x fraction, day 1 | `src/farmbench/engine/automation.ts:345-380` | source-verified |
| Blowout repair (direct) | `repair_tile` | structures / cash at 8% of install | `src/farmbench/tools/registry/infrastructure.ts:1020-1080` | source-verified |
| Blowout repair (order) | `applyTileRepairCompletion` | structures / cash from the order's `repairCostCents` | `src/farmbench/engine/crop-interventions.ts:190-221` | source-verified |
| Irrigation energy | `applyIrrigateCompletion` | utilities / cash | `src/farmbench/engine/water-rights.ts:2017-2033` | source-verified |
| Water ops | `manage_water_ops` | pivot service 6,000 c repairs; frost 18,000 c crop protection; trough heater 3,500 c | `src/farmbench/engine/water-operations.ts:418-424`, `:532-540`, `:678-690` | source-verified |

**TD-01 (Medium):** installed tile capital is never priced into NAV. The
installation and repairs debit the `structures` ledger account, but the NAV
`structures` bucket is built only from `state.structures`
(`src/farmbench/engine/scoring.ts:818-874`, `:926`), and no scoring helper reads
`field.drainage` (grep for `tile`/`drainage` in `scoring*.ts` returns nothing).
A 40-acre install at 95,000 c/ac therefore removes 3,800,000 c of NAV with no
asset offset, while the drainage benefit is real. Either price the tile at its
condition-scaled basis (like `infrastructureAssetNavValueCents`,
`scoring-nav-helpers.ts:35-48`) or post it as an expense with a disclosed
no-asset notice. No money mint was found: every cost posts once and repair
cannot double-charge (direct repair zeroes the bound order's cost,
`infrastructure.ts:1050-1075`).

Stage verdict: **partially functional** (posting correct, NAV incomplete).
