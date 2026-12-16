# Stage 5 — Cold chain

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do `manage_dairy action=cool_tank|service_cooler`, per-tick warming/cooling, dump shares, notices, recovery and Night emergency effects work?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_dairy` actions `cool_tank`, `service_cooler`, `clean_spill`, `repair_fire`, `treat_mastitis` |
| Registration | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (dairy actions) |
| Engine | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` (661), `#nextTankTempC` (207), `#tankDumpShare` (635), `#tankDumpNotice` (693), `#TANK_TEMP_SAFE_MAX_C` (4), `#TANK_TEMP_FULL_DUMP_C` (9), `#milkAndBlock` (779) |
| Night | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` advances tank physics; a working cooler removes heat, passive leak warms |
| Recovery | Paid cooler service/tank cooling; product spill quarantines milk lot and herd until `cleanDairyProductSpill` posts a once-keyed disposal
| Persisted state | herd `tankTempC`, spills, incidents
| Observation/alert | dump notice, grade write-down, incident history (max 8 entries)
| Ledger/NAV | service/cleanup costs post; dumped milk loses value
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Gap (MC-01b)
The `collect` capacity/quality gate reads the bound herd's own `tankTempC`, while the sale gate derives temperature from `bulkTankObservation` → `headWeightedTankTempC` across all dairy herds. With more than one dairy herd, milk can be collected from a warm tank that the sale-side average hides, or blocked from a cool tank the average warms. One authority should decide.
