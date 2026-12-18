# Stage 8 — Winter, cold and storm exposure

**Verdict: Fully functional.** An uncovered header loses condition/NAV from cold and storms; a covered, laid-up header is spared; both are observable and recoverable. Prior gaps (silent lay-up no-op, unlimited cold-exposure drain) are resolved in current source.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `lay_up_machine` provider-visible with non-destructive codes | source-verified | `tools/registry/machinery-logistics.ts#layUpToolEntry` (1517+) `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, 8,500¢ posting | pass — Resolved since prior audit: COMMON-08 |
| Cold exposure bounded per machine-year | source-verified | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (1609), applied `machinery-system.ts#applyMachineColdExposure` 2643 | pass — Resolved since prior audit (prior GH-COLD-CAP) |
| `COLD_START_UPSET_PCT` / `COLD_WEAR_MULTIPLIER` exported and consumed | source-verified | `machinery.ts#COLD_START_UPSET_PCT` (1585), `#COLD_WEAR_MULTIPLIER` (167); `machinery-system.ts` 438–440, 1588–1595 | pass |
| Stored header takes storm/flood damage via live caller | source-verified | `infrastructure-assets.ts#applyMachineStormDamage` (1477–1534) explicitly covers headers, comments 1471–1475; called `engine/events.ts#1196`; `applyStructureWeatherDamage` called at 1189 | pass |
| `protectAssetsFromFlood` reachable for stored assets | source-verified | `infrastructure-assets.ts#protectAssetsFromFlood` (1670+); `tools/registry/infrastructure.ts#938` live caller | pass |
| Cover/protection is observable and recoverable via repair | source-verified | `MACHINE_STORM_DAMAGE` notice names `repair_machine`; `floodProtected`/`layUp` on status; `lay_up_machine` | pass |
| Covered, maintained header emerges serviceable next season | source-verified | `machineStormSheltered` (1455–1469) checks laidUp + shed condition; year rollover clears `machineLaidUpForYear` | pass |

## Complete trace

- **Exposed:** `lay_up_machine`, `unlay_machine`, `protect_assets` / infrastructure flood action, `respond_to_incident`, `get_machine_status`, `get_observation`.
- **Reachable:** lay-up requires a covered, non-failed shed with free square footage and cash; storm/flood events carried by `events.ts#createEventSystem` on isolated streams.
- **Executed:** Night `applyMachineLayUp` + `applyMachineColdExposure` + `applyStructureWeatherDamage`/`applyMachineStormDamage` (events) + `protectAssetsFromFlood` (infrastructure tool). Condition writes all route through `withRecomputedResale`.
- **Effective:** uncovered header loses condition/NAV; laid-up/protected header takes zero cold loss; storm write-down computed from resale delta with a notice.
- **Observable:** cold-start alert (`machine:cold_start`), `MACHINE_COLD_EXPOSURE`, `MACHINE_STORM_DAMAGE`, `crop:lodging`; all name enabling tools.
- **Settled / durable:** 8,500¢ lay-up ledger line once; storm write-down is state-only (settled at later sale/repair); invariants post-invoke.
- **Economical:** no runtime probe.

Findings touching this stage: none open.
