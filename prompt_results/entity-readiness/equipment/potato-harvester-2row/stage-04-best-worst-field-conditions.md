# Stage 04 - Best and worst field conditions

**Stage question:** Do mud, frost, forced traffic and cold season change wear; does persisted condition drive grounding and work rate; and do trafficability, stone class and frost reach observation before commit?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Mud x2.5, frozen x1.6, forced x1.5 wear multipliers | src/farmbench/engine/machinery.ts#weatherWearMultiplier (193) | source-verified | Confirmed |
| Cold-season wear multiplier is 4 against 0.5 in season | src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (181); machinery-system.ts createMachinerySystem wearFactor | source-verified | Drift (Low) |
| Grounding below condition 40 and rate bands 1 / 0.8-0.9 / 0 | src/farmbench/engine/machinery.ts#machineGrounded (705), #machineWorkRateFactor (374), #GROUNDED_CONDITION (636) | source-verified | Confirmed |
| Frozen non-trafficable ground pauses an active order | src/farmbench/engine/machinery-system.ts#createMachinerySystem frozenPaused branch | source-verified | Confirmed |
| Trafficability / frost / stone inputs reach observation | src/farmbench/engine/observe.ts#buildObservation; observe-alerts | source-verified | Confirmed |

## Trace

work tick -> workWeatherContext(soil water/temp/override) -> weatherWearMultiplier -> applyMachineWear -> condition write -> machineWorkRateFactor / machineGrounded -> order pause notice. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Mud, frozen and forced multipliers are bounded and source-verified.
- The prompt states a cold-season wear factor of 2; the exported authority is `COLD_WEAR_MULTIPLIER = 4` with 0.5 in season (Low documentation drift, shared across the fleet).
- A late freeze after a valid order is paused (not silently worn), and a traffic override deliberately continues on the priced forced-work path.
