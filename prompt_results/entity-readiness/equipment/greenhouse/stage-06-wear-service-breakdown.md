# Stage 6 - Wear, service and breakdown

## Stage question

Can heaters, vents, pumps and sensors fail, turning a good setpoint into a bad climate; does a failure remove the affected control from `setGreenhouseClimate`; does `advanceGreenhouseNight` then drive climate off-target and disease upward; does `buildObservation` report the fault with a specific code; and is service a reachable path with cost and time?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Seeded fault chance per seam-night | `src/farmbench/engine/greenhouse-climate.ts:35` (`0.004`), rolled at `:410-430` | source-verified | Confirmed |
| Fault kinds heater/vent/sensor | `src/farmbench/engine/greenhouse-climate.ts:426-428` | source-verified | Confirmed |
| Fault lasts 7 absolute days | `:37` (`GREENHOUSE_FAULT_DURATION_DAYS = 7`), `:428` | source-verified | Confirmed |
| Fault blocks the matching control | `src/farmbench/engine/greenhouse-climate.ts:179-191` (`CONTROLLER_FAULT`) | source-verified | Confirmed |
| Faulted night drives inside temp to outside+3 | `src/farmbench/engine/greenhouse-climate.ts:434-435` | source-verified | Confirmed |
| Fault raises humidity +6 | `src/farmbench/engine/greenhouse-climate.ts:451` | source-verified | Confirmed |
| Service clears the fault for 2,500 c | `src/farmbench/engine/greenhouse-climate.ts:610-662` (`GREENHOUSE_SERVICE_COST_CENTS`) | source-verified | Confirmed |
| Service is idempotent per day | `src/farmbench/engine/greenhouse-climate.ts:617-620` (`ALREADY_SERVICED`) | source-verified | Confirmed |
| Unrepaired expiry books residual 1,500 c | `src/farmbench/engine/greenhouse-climate.ts:52-56`, `:332-388`, `:473-475` | source-verified | Confirmed |
| Fault surfaced with enabling tool | `greenhouseAlerts` at `:690-699`; status `nextTool` at `greenhouse.ts:242-247` | source-verified | Confirmed |

## Full trace

1. **Public tool** - `manage_greenhouse action=service`.
2. **Schema** - `fieldId`.
3. **Handler** - `serviceGreenhouseClimate` (`greenhouse.ts:76`).
4. **Engine mutation** - clears `fault`, stamps `lastServiceOrdinal`.
5. **Scheduler/Night** - fault roll, expiry and residual debit in `advanceGreenhouseNight`.
6. **Observation** - high-severity fault alert plus status fault object.
7. **Ledger/NAV** - one `repairs`/`cash` pair (2,500) on service; 1,500 on unrepaired expiry.
8. **Invariants** - fault kind/untilDay validated (`invariants-extra.ts`).

## Source-verified specifics and gaps

- The fault genuinely changes the climate: inside temperature collapses to outside+3 and humidity rises, both feeding disease.
- Waiting out a fault is strictly more expensive in climate terms and adds the residual debit; servicing is the cheaper recovery.
- No physical wear/condition counter exists for greenhouse equipment; failure is a seeded event, not a wear curve. This is by design in the current source.
