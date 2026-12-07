# Stage 08 — Winter lay-up and cold start

## Stage question

Does `lay_up_machine` post 8,500¢ and does the machinery system apply lay-up at Night, does a cold start with summer diesel carry 0.25 risk (and refuse), and is overnight cold-exposure loss capped at 8% per night for at most 6 exposures a year?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `lay_up_machine` provider-visible; `unlay_machine` and `draw_machine_from_layup` also exist |
| Reachable | Pass | source-verified | Requires a covered, intact shed with floor space and cash |
| Executed | Pass | source-verified | Tool posts one ledger line and stamps lay-up; Night pass also lays up |
| Effective | Partial | source-verified | Cold-start refusal is real; the 6-exposure annual cap is absent |
| Observable & recoverable | Pass | source-verified | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_LAID_UP`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`; `unlay_machine` |
| Settled & durable | Pass | source-verified | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `coldExposureCount` persisted |
| Repeatable & economical | Partial | source-verified | Automatic Night lay-up can spend without request or funds check |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 8,500¢ lay-up cost | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (`:2318`) | source-verified | Confirmed |
| Tool posts one line | `src/farmbench/tools/registry/machinery-logistics.ts:1513-1574` | source-verified | `repairs` debit / `cash` credit |
| Explicit refusal codes | `machinery-logistics.ts:1441-1499` | source-verified | Storage/shed/busy/cash refusals are non-destructive |
| Night lay-up caller | `machinery-system.ts:679-681`, `#applyMachineLayUp` (`:2404-2527`) | source-verified | Runs in Night pass |
| Automatic lay-up ignores request | `machinery-system.ts:2404-2407` | source-verified | `const automatic = true;` then `if (!isFreezingSeason(...)) return` |
| No cash guard on automatic lay-up | `machinery-system.ts:2457-2474` | source-verified | `applyEffects` post; no `cashCents` check (contrast service `:2658`) |
| Cold-start risk 0.25 | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (`:1494-1500`), `#COLD_START_UPSET_PCT` (`:1491`) | source-verified | 0.25 with summer diesel when freezing |
| Cold-start refusal | `src/farmbench/engine/scheduler/machine-capability.ts:266-284` | source-verified | `COLD_START_REFUSED`, `enablingTool: refuel` |
| Exposure loss formula | `machinery.ts#machineColdExposureLossPct` (`:1525-1542`) | source-verified | Up to 8% per night |
| Exposure application | `machinery-system.ts:2534-2593` | source-verified | Loss decays `1/(1+n×0.25)`; no 6-exposure guard |
| Six-exposure cap | none found | source-verified (absence) | No constant, counter limit or branch caps `coldExposureCount` |
| Sprayer water freeze | `machinery.ts#sprayerWaterFreezeRisk` (`:1509-1511`) | source-verified | Applies to tank-less implements |

## Full trace

- Public tool: `lay_up_machine` (`machinery-logistics.ts:1394-1615`); `unlay_machine` (`:1629`), `draw_machine_from_layup` (`:1759`).
- Schema / registration: M/A/E; machineId, structureId, dry_run.
- Handler: shed cover/condition/space, catalog implement existence, cash, busy order, optional preview; posts and stamps.
- Engine mutation: `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `sprayerLayUp` for a sprayer.
- Scheduler / Night: automatic lay-up, then cold exposure, in the Night branch (`machinery-system.ts:679-686`).
- Observation: `get_machinery_status.laidUp`, `layUpYearIndex`, `sprayerLayUp`, `coldStartRiskPct`; notices.
- Ledger / NAV: 8,500¢ `repairs`/`cash`; condition loss recomputes resale.
- Invariants: lay-up and exposure fields are optional typed state.

## Source-verified specifics and gaps

- **UT-01 (High):** the prompt's "at most 6 exposures a year" is not implemented. The loss decays but a machine left exposed for an entire freeze season can lose far more than six nights' worth; only shed capacity and automatic lay-up bound it in practice.
- **UT-02 (Medium):** because `automatic` is hard-coded true, the Night pass lays up every idle machine with shed space during the freeze season and charges 8,500¢ each without an agent request. There is no cash check in this path, and the ledger model has no non-negative cash invariant (`src/farmbench/engine/ledger.ts:147-201`; `src/farmbench/engine/state/invariants.ts:210-214` checks integer equality only).
- The tool path and the Night path both write lay-up; the tool sets `layUpThroughYearIndex` so a second charge is avoided for the same year.
- No runtime probe was performed.
