# Stage 8 - Winter lay-up and cold start

## Stage question

Does `lay_up_machine`/`winterise_irrigation` post the published cost; is `applyMachineLayUp` invoked at Night before the freeze deadline; does a missed winterisation burst pipes as real state; does a cold start with summer diesel carry 0.25 failure risk; and is `machineColdExposureLossPct` capped at 8% per night and 6 exposures a year?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Lay-up cost 8,500 c | `src/farmbench/engine/machinery-system.ts:2318` (`MACHINE_LAY_UP_COST_CENTS`) | source-verified | Confirmed |
| Night lay-up pass | `machinery-system.ts:680` (`applyMachineLayUp`), `:2404-2527` | source-verified | Confirmed |
| Lay-up needs a covered, intact shed | `machinery-system.ts:2389-2442` (`NO_COVERED_SHED`) | source-verified | Confirmed |
| Lay-up tool explicit codes | `src/farmbench/tools/registry/machinery-logistics.ts:1394-1470` (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`) | source-verified | Confirmed |
| Winterise fee 6,000 c posted at booking | `src/farmbench/tools/registry-work-orders.ts:2340-2375`; `src/farmbench/engine/water-rights.ts:938` (`WINTERISATION_COST_CENTS`) | source-verified | **IP-M1** |
| Winterise stamp only on completion | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` (`:1139`) | source-verified | Confirmed |
| Deadline day 280 | `water-rights.ts:927` (`WINTERISATION_DEADLINE_DAY`) | source-verified | Confirmed |
| Burst on overdue + cold snap | `water-rights.ts:991-1010` (`burstPipeOutcome`) | source-verified | Confirmed |
| Cold start risk 0.25 | `src/farmbench/engine/machinery.ts:1491-1500` (`COLD_START_UPSET_PCT`) | source-verified | Confirmed |
| Exposure loss capped at 8% per night | `machinery.ts:1525-1542` (`machineColdExposureLossPct`) | source-verified | Confirmed |
| No hard 6-exposure cap | `src/farmbench/engine/machinery-system.ts:2577-2588` (decay `1/(1+count*0.25)`) | source-verified | **IP-L1** |

## Full trace

1. **Public tools** - `lay_up_machine`, `winterise_irrigation`, `repair_burst_pipe`.
2. **Schema** - `machineId`, `structureId`, `fieldId`.
3. **Handler** - lay-up (`machinery-logistics.ts:1394`), winterise (`registry-work-orders.ts:2277`).
4. **Engine mutation** - `laidUp`/`layUpYearIndex`, `winterisedYearIndex`, `burstUntilDay`.
5. **Scheduler/Night** - automatic lay-up; cold exposure; burst stamp.
6. **Observation** - `MACHINE_COLD_EXPOSURE`, winterisation deadline alert (`observe-alerts.ts:1177`).
7. **Ledger/NAV** - 8,500 lay-up; 6,000 winterise; 65,000 burst repair.
8. **Invariants** - lay-up year and burst stamps are bounded state.

## Source-verified specifics and gaps

- The burst consequence is real and persisted, and the deadline is observable before it closes.
- **IP-M1**: the 6,000 c winterisation fee is posted when the work order is created, before it completes, and without binding the pivot machine. The automatic lay-up can also charge 8,500 c for the same pivot, so a winter can carry two charges. This is the prompt's "winter-fee" caveat, still open.
- **IP-L1**: cold exposure uses a decaying per-night loss, not a hard six-night annual cap. The per-night 8% cap is real.
- The pivot has `winterDiesel: false` from the acquisition stamp, so a freezing start carries the 0.25 risk until refuelled with winter diesel.
