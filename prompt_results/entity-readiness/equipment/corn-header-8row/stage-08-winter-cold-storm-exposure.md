# Stage 08 - Winter, cold and storm exposure

**Stage question:** Do storm/flood paths reach stored implements, does uncovered winter storage cost condition, and is there a recoverable path (cover, move, repair)?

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
| Flood protection reaches machines | src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood (1569) | source-verified | Confirmed |
| Storm damage touches structures and infrastructure assets, not machinery | src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage (1233); events.ts (1183) | source-verified | Gap (Medium) |
| Cold exposure damages unstored machines; lay-up protects | src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534) | source-verified | Confirmed |
| Lay-up and unlay paths | src/farmbench/engine/machinery-system.ts#applyMachineLayUp (2404); registry/machinery-logistics.ts layUpToolEntry (1391) | source-verified | Confirmed |
| Per-night 8% cap; no hard 6-night cap | src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525); machinery-system.ts#applyMachineColdExposure | source-verified | Gap (Low) |

## Trace

storm event -> applyStructureWeatherDamage (structures/assets only) -> cold Night -> applyMachineColdExposure -> condition/resale write -> lay_up_machine / unlay_machine / repair. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- A stored header is protected from freeze by lay-up and from flood by floodSafe, but a storm damages only structures and infrastructure assets, so a shedded header takes no storm damage (Medium).
- There is no literal six-night cold cap; loss attenuates with exposure count (Low, shared).
