# Stage 8 — Winter lay-up and cold start — Self-propelled sprayer (`sprayer_self_propelled`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: lay-up cost 8,500¢ | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:1455` |
| source-verified: Night lay-up applier | `engine/machinery-system.ts#applyMachineLayUp:1541` |
| source-verified: cold-start risk 0.25 on summer diesel in freeze | `engine/machinery.ts#coldStartFailureRisk:1307` |
| source-verified: cold loss ≤8%/night, ≤6 exposures | `engine/machinery.ts#machineColdExposureLossPct:1331; engine/machinery-system.ts#applyMachineColdExposure:1647` |
| source-verified: sprayer lay-up drains and segregates | `engine/machinery.ts:106; engine/machinery-system.ts:1595` |

## Full implementation trace

**Public tool/action.** `lay_up_machine` / `unlay_machine` (`machinery-logistics.ts:1117`, `:1344`), `refuel` with winter grade.

**Schema/registration.** Lay-up schema admits `machineId`/`machine_id`, structure and grade aliases; one entry each.

**Availability.** Cash ≥8,500¢, serviceable machine, no active order and a covered shed are required; handler returns `UNKNOWN_MACHINE`/`INSUFFICIENT_FUNDS` specifically.

**Engine mutation.** `applyMachineLayUp` runs at Night (automatic in `realism_v1`, opt-in via `layUpRequested` in `standard`), posts 8,500¢ repairs↔cash, stamps `laidUp`/`layUpYearIndex` and uses `withRecomputedResale`. `applyMachineColdExposure` skips covered machines and caps at 6 exposures/year.

**Scheduler/Night.** `machineLaidUpForYear` removes a stored machine from capacity and binding until the year rolls over or `unlay_machine`.

**Observation.** `MACHINE_LAID_UP` maps to `unlay_machine`; `MACHINE_COLD_EXPOSURE` maps to `lay_up_machine` in `observe-alerts.ts`.

**Ledger/NAV.** Storage prep posts once per machine/year; cold loss writes resale through the canonical helper.

## Conclusion

Storage prep, exposure cap and cold-start risk consume persisted state. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
