# Stage 09 - Winter lay-up and cold start

**Stage question:** Does lay-up charge 8,500 c and make the unit unhitchable without an activation path; are cold exposure and cold-start risk bounded and non-destructive; and is un-lay-up a real transition?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Lay-up posts 8,500 c and stamps laidUp/layUpYearIndex/structure id | src/farmbench/engine/machinery-system.ts#applyMachineLayUp (2404), #MACHINE_LAY_UP_COST_CENTS (2318) | source-verified | Confirmed |
| Provider-visible lay_up_machine with explicit codes and unlay path | src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry (1391), unlay_machine (1629), draw_machine_from_layup (1759) | source-verified | Confirmed |
| Cold-start risk 0.25 on summer diesel in a freeze | src/farmbench/engine/machinery.ts#coldStartFailureRisk (1494), #COLD_START_UPSET_PCT (1491) | source-verified | Confirmed |
| Per-night exposure capped at 8% | src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525) | source-verified | Confirmed |
| No hard 6-night annual cap: loss attenuates by 1/(1+0.25n) with a 10% floor | src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534) | source-verified | Gap (Low) |
| Night auto-lay-up lays up every machine with shed space | src/farmbench/engine/machinery-system.ts#applyMachineLayUp (automatic = true) | source-verified | Observation |

## Trace

freezing Night -> applyMachineLayUp -> 8,500 c ledger + laidUp stamp -> applyMachineColdExposure skips covered units -> coldStartFailureRisk -> condition/resale write -> unlay/draw tool path. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The 8% per-night cap and the 0.25 summer-diesel penalty are source-verified.
- There is no literal six-night annual cap: the per-night loss is attenuated by exposure count down to a 10% floor, which bounds but does not stop exposure (Low).
- Lay-up is automatic in the Night pass (`automatic = true`), so it debits 8,500 c per covered machine without an explicit `lay_up_machine` request; the tool path also exists.
