# Stage 8 — Winter lay-up and cold start (irrigation pivot)

Lay-up and cold exposure consume persisted state at Night; the irrigation pivot has an additional field-level winterisation path that diverges from the advertised machine seam.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Lay-up cost | source-verified | `engine/machinery-system.ts:1455` `MACHINE_LAY_UP_COST_CENTS=8500`; Night pass (`:1541-1639`) and tool path (`tools/registry/machinery-logistics.ts:1117-1360`) post one `repairs`/`cash` pair and stamp `laidUp`/`layUpYearIndex`. |
| Cold start | source-verified | `engine/machinery.ts:1307-1348` summer diesel in a freeze → `coldStartFailureRisk=0.25`; overnight loss ≤8% and ≤6 exposures/year (`machinery-system.ts:1687-1703`). |
| Freeze deadline | source-verified | `engine/machinery.ts:1248-1259` `isFreezingSeason`/`daysUntilFreezingSeason` drive notices; `calibrate_equipment` refuses a laid-up or freezing day (`machinery-logistics.ts:148-175`). |
| Field winterisation | source-verified | `tools/registry-work-orders.ts:1922-2006` posts 6,000¢ and can complete without a machine. See winter-fee. |

## Complete trace

- **Executed** — Night machinery system runs lay-up then cold exposure (`machinery-system.ts:519-523`).
- **Effective** — laid-up units lose no condition in a freeze; unstored units lose up to 8%.
- **Observable** — deadline and risk shown in `get_machinery_status` (`machinery.ts:796-806`) and alerts.
- **Recoverable** — `lay_up_machine` is the enabling tool on cold-exposure notices.

## Stage verdict: **Partially functional**

Applicable findings: winter-fee.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
