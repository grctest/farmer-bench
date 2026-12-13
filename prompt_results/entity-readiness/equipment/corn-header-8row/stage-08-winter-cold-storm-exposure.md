# Stage 8 - Winter, cold and storm exposure

Verdict: **Fully functional** (source-verified).

## Claim under test

Off-season the header is shed-stored. Storm, flood and freeze reach a stored implement through live callers; uncovered lay-down costs condition; a covered, maintained header emerges serviceable; the event is observable and recoverable.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Storm damage | `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage` 1482-1545: unsheltered fleet machines (headers included) lose condition and resale, `MACHINE_STORM_DAMAGE` notice naming `repair_machine` | source-verified |
| Live caller | `src/farmbench/engine/events.ts` 1190-1204, on storm/structure-damage events | source-verified |
| Shelter predicate | `#machineStormSheltered` 1458-1474: laid up for the current year with a working shed (or no shed id) is spared | source-verified |
| Lay-up tool | `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts` 1567+): `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`; one 8,500c ledger line; `unlay_machine` reverses | source-verified |
| Cold soak | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` 2601-2705: exposed non-laid-up machine loses `machineColdExposureLossPct` (cap 8%/night, decaying), `MACHINE_COLD_EXPOSURE` notice | source-verified |
| Flood protection | `#protectAssetsFromFlood` 1680-1745 marks machines `floodSafe`; live caller `src/farmbench/tools/registry/infrastructure.ts` 895 | source-verified |
| Observability | `machine:laid_up` alert (observe-alerts.ts 1550-1563), cold-start alert >=25% (1565-1575) | source-verified |
| Recovery | `repair_machine`, `lay_up_machine`, `unlay_machine`, flood protection | source-verified |

## Notes

- Both directions of the shelter predicate are exercised by the same function: a laid-up header takes no storm or cold write; an exposed one does.
- Cold exposure is once per machine per day.
- No runtime weather event was probed.
