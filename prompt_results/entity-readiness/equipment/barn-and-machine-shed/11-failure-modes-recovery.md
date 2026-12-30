# 11. Failure modes and recovery.

## Scope

The distinct failures are a storm-torn barn, a flooded shed, a 20-head capacity loss, an overstock attempt, a double repair claim, and a sale of an already-disposed structure. Verify each has a specific non-destructive rejection code and a recovery path: protect, repair, restock within capacity, re-list.

## Evidence matrix

| Failure | Rejection / signal | Non-destructive? | Recovery path | Evidence |
|---|---|---|---|---|
| Storm-torn barn | `STRUCTURE_STORM_DAMAGE` notice + `enablingTool: repair_structure`; `get_structure_status.stormDamagePct` | Yes — condition is lost but no cash is taken | `repair_structure` after a construct work order (throttled to +35/yr, F-BMS-02) | source-verified + in-process + BMS-10 |
| Flooded shed | `FLOOD_ASSET_DAMAGE` notice; `NO_FLOOD` refusal names `payForSandbags: true` and the 25 000c price | Yes | `protect_flood_assets` (free in a flood window) | source-verified + in-process + BMS-04 |
| 20-head capacity loss | `HOUSING_FULL` with `failedBarns: 1`, `capacityHead: 80`, `nominalCapacityHead: 100` | Yes | `repair_structure` (`enablingTool` on `create_housing`) / restock within capacity | source-verified + in-process |
| Overstock attempt | `HOUSING_FULL` with `assignedHead` / `requestedHead` / `capacityHead` | Yes | `move_herd` to another pen, sell head | source-verified |
| Double repair claim | second `repair_structure` returns `PRECONDITION_FAILED` (`constructReady` cleared) | Yes — no second charge | start + activate another construct order (next crop year, F-BMS-02) | source-verified + in-process |
| Sale of an already-disposed structure | `UNKNOWN_STRUCTURE` | Yes | rebuild or ignore | source-verified |
| Sell while a machine is laid up | `PRECONDITION_FAILED` + `enablingTool: draw_machine_from_layup` | Yes | draw out then sell | source-verified + BMS-08 |
| Sell while a herd is housed | **`OK`** (HSG housing ids bypass the check) | n/a — no gate fires | — | **F-BMS-01** |
| Lay-up with no/failed shed | `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` | Yes — no charge | repair the shed, draw a machine out, or buy a shed | source-verified + in-process |

## Invariants (`assertStateInvariants`)

- `assertStructures` (`invariants.ts:887`): unique id, non-negative capacity, condition 0..100, non-negative resale.
- `assertStructureReferences` (`invariants.ts:868`): every `machine.layUpStructureId` must still exist. It deliberately does **not** check housing references.
- Post-invoke assertion: `src/farmbench/runner/dispatcher.ts` runs `assertStateInvariants` on post-invoke state (per the remediation note; confirmed the import/call sites exist).
- No invariant caps `state.housings[].capacityHead` against the barn floor, so a sold bucket barn leaves the pen capacity intact (F-BMS-01).
- No invariant rejects `stormDamagePct > 40` (the 40% is per-event, not a record bound).

## Status

- Evidence class: `source-verified` + in-process source evaluation + committed-artifact
- Runtime probe: not performed
- Outcome: **partially functional** — five of six named failures are specific and recoverable; the sale/occupancy gate is missing

