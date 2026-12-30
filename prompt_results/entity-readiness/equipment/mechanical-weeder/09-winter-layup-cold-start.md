# 9. Winter lay-up and cold start

## Scope anchor

`applyMachineLayUp` charges 8500¢ and changes stored state so the weeder cannot
be hitched without an activation path. `machineColdExposureLossPct` caps exposure
at 8% per night and decays with each exposure night; `coldStartFailureRisk`
applies the 0.25 summer-diesel-in-freeze penalty. Un-lay-up and cold-start retry
are real non-destructive transitions.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Explicit lay-up tool | `tools/registry/machinery-logistics.ts#layUpToolEntry` (`lay_up_machine`, order 72.8) | Requires a covered, intact, non-full `machine_shed`; rejects `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS`, `UNKNOWN_IMPLEMENT`; `dry_run` previews. Success posts one `repairs`/`cash` 8500¢ line and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`. | source-verified |
| Automatic Night lay-up | `engine/machinery-system.ts#applyMachineLayUp` (line 2599) | In the freezing season (or when `layUpRequested`) lays up idle machines in a free shed for the same 8500¢; appends `NOTICE-LAY-UP`; no-op without cover. | source-verified |
| Activation gate | `tools/registry-work-order-activation.ts` line 1446, `engine/machinery.ts#machineLaidUpForYear` (line 778) | A laid-up machine in the current year cannot be bound: `MACHINE_LAID_UP` with `enablingTool: unlay_machine`. | source-verified |
| Un-lay / draw-out | `unLayUpToolEntry` (`unlay_machine`, 72.85), `drawMachineFromLayupToolEntry` (`draw_machine_from_layup`, 72.86) | `unlay_machine` clears the stamps at 8500¢ (refuses when not laid up or insufficient cash); `draw_machine_from_layup` clears the stamps at no charge, preserving condition/resale. Both are non-destructive transitions. | source-verified |
| Cold exposure | `machinery.ts#machineColdExposureLossPct` (line 1690); `machinery-system.ts#applyMachineColdExposure` (line 2721) | Night, freezing season: severity = (2 − temp)/10, loss = min(8%, severity × (4 + risk×16)); decays by `max(0.1, 1/(1+0.25×priorNights))`; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; laid-up + covered shed machines exempt; condition loss is written with recomputed resale; notice `MACHINE_COLD_EXPOSURE` names `lay_up_machine`. | source-verified |
| Cold start | `machinery.ts#coldStartFailureRisk` (line 1664), `COLD_START_UPSET_PCT = 0.25`; `machine-capability.ts` line 290 | `winterDiesel` false + freezing → 0.25; a tractor with an onboard tank is refused `COLD_START_REFUSED` (`enablingTool: refuel`) when the risk is > 0. The weeder has no tank, so it takes the cold-soak path (risk from `sprayerWaterFreezeRisk`, i.e. 0.25 when freezing, cold exposure loss) rather than a start refusal; its tractor carries the fuel-start gate. | source-verified |
| Winter diesel | `refuel` handler (~779-940) | Winter grade sets `winterDiesel: true`, clearing cold start risk; summer grade leaves it set. | source-verified |

## End-to-end trace

`lay_up_machine` → `coveredShedForLayUp` → ledger 8500 → `laidUp` stamp →
activation `MACHINE_LAID_UP`. Night `applyMachineLayUp` (auto) and
`applyMachineColdExposure` run for lifetime state. `unlay_machine` /
`draw_machine_from_layup` clear the stamp, restoring dispatch; `refuel` with
winter diesel clears `COLD_START_REFUSED`.

## Verdict

**Fully functional (source-verified)** for lay-up and cold exposure. Runtime not
probed.
