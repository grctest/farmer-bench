# Stage 3 - Rotation and enabling

Source-only: no probe. Claims **source-verified**.

Tools (all `housingToolEntries`, livestock domain, `M/A/E` unless noted): `assign_pasture` (order 82), `manage_pasture action=assign` (`field-work.ts:1506`), `check_rotation` (81.7), `rotate_pasture` (81.6), `graze_paddock` (81.8), `fence_check` (81.5), `heat_paddock_water` (81.9), `establish_paddock` (81.75), `move_herd` (81.4), `create_housing` (81.3).

| Check | Source-verified behaviour |
| --- | --- |
| Leased field becomes grazable | `assign_pasture` -> `validatePastureAssignment` (failed infrastructure -> `PASTURE_ASSET_FAILED` with `repair_infrastructure_asset`; standing crop/energy site blocked) then sets `pastureAcres` and seeds `forageKgHa`. |
| Paddock creation | **Exists publicly**: `establish_paddock` transfers standing forage from assigned pasture fields (capped 4,000 kg/ha), debits the source fields, sets a 21-day starting rest, and persists one bounded record (max 64). The prompt's "do not assume a paddock-creation tool" is answered: it exists. |
| Move/rotate | `rotate_pasture` validates the herd's recorded location (a caller cannot rest a paddock the herd was never on), one bout per herd per day, destination fence, capacity, water freeze and 21-day rest via `checkRotation`, grazes the destination one day, credits the herd reserve (`creditGrazedIntake`) and rests the vacated paddock. |
| Direct graze | `graze_paddock` requires the herd to stand in the paddock (`PRECONDITION_FAILED` with `enablingTool: rotate_pasture`), gates via `checkRotation`, grazes 1-7 clamped days, credits reserve, stamps `lastGrazeYearIndex/Day`. |
| Aliases | `tMinC` is accepted and echoed as ignored; water temperature is seeded (`paddockTMinC`). |
| Fence gate | `checkRotation` refuses `FENCE_DOWN`; `fence_check` sets/repairs `fenceOk`. A fresh paddock defaults to `fenceOk: true` in `grazingPaddockFor`, so entry is not blocked. |
| Water gate | `waterFreezeFraction >= 0.5` -> `WATER_FROZEN` unless heated; `heat_paddock_water` pays 2,500 cents (utilities/cash) and persists `waterHeated: true` permanently. |
| Capacity gate | `move_herd` fails `HOUSING_FULL`; paddock acres are bounded by farm acres at establishment. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass (heater posts), Repeatable pass.

Stage verdict: **fully functional** for the enabling path.
