# Stage 10 — Failure modes and recovery (generator)

**Intent.** Guards reject specifically and non-destructively with an actionable path.

| Guard | Result | Recovery |
|---|---|---|
| Overdue uninspected | `INFRASTRUCTURE_INSPECTION_DUE` + Night risk | `inspect_infrastructure_asset` (notice gap F-04) |
| Failed asset | `INFRASTRUCTURE_FAILED`/`_GENERATOR`, backup disabled | `repair_infrastructure_asset`; `get_power_status` |
| Blocked field | `PASTURE_ASSET_FAILED`/field-work gate/scheduler generic reason | repair (scheduler says advance_one_day — F-03) |
| Lost housing/storage | N/A | N/A |
| Raised spoilage | N/A | N/A |
| Low fuel / outage | `GENERATOR_LOW_RESERVE` (mapped) / `STORM_GRID_OUTAGE` (mapped) / `POWER_UNAVAILABLE` (mapped) | `refuel_generator` / `report_grid_outage` |
| Storm/flood at cap | storm damage unwired (F-02); flood live; protection rejects ids (F-05) | `protect_flood_assets` gap |
| Lien-blocked sale | independent | `release_lien` |
| No power from registration | F-G1 | install switch + refuel |

**Non-destructive (source-verified):** rejected repair returns original state; failed construct grants no condition; duplicate registration rejected before ledger; overload outage leaves meter unchanged (`settlePowerExport` -> `GRID_DOWN`).

**Evidence matrix:** non-destructive [source-verified Pass]; power guard disclosure [source-verified Pass]; infra disclosure [source-verified Partial F-03/F-04]; registration/protection gaps [source-verified F-G1/F-05].

**Findings:** F-03, F-04, F-05, F-G1. **Regression:** + each guard named + enabling tool; - rejected repair leaves cash/condition unchanged; failed generator cannot carry outage load.
