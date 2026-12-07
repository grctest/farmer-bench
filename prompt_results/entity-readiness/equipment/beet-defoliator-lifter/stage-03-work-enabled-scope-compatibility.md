# Stage 03 - Work enabled, crop scope and compatibility

**Stage question:** Do `checkMachineConfigure` and `headerCoversCrop` enforce [sugar_beet] at activation, bind a compatible 200 hp tractor with 0.5 h attach, and derive 2.5 ac/h from width, speed and `machineWorkRateFactor`?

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
| Power requirement gate: tractor must offer at least the catalog hp | src/farmbench/engine/machinery.ts#checkMachineConfigure (832) | source-verified | Confirmed |
| Crop scope is enforced at activation, not by a caller label | src/farmbench/engine/scheduler/machine-capability.ts (541, 818); CROP_SCOPE_MISMATCH | source-verified | Confirmed |
| Attach switch costs 0.5 h and travel distance at the resolved speed | src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS (761), #checkMachineConfigure | source-verified | Confirmed |
| Capacity follows the catalog rate scaled by persisted condition | src/farmbench/engine/scheduler/index.ts (1030); machinery.ts#machineWorkRateFactor | source-verified | Confirmed |
| Committed / leased-out / grounded / laid-up units are excluded from binding | src/farmbench/engine/scheduler/machine-capability.ts (185); machinery.ts#machineGrounded (705), #machineLaidUpForYear (716) | source-verified | Confirmed |

## Trace

create work order -> scheduler bindQualifiedMachine -> capability/scope/grounding -> configure check -> attach hours -> capacity = rate x condition factor -> active order. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The [sugar_beet] scope is a hard activation gate: an order on another crop returns CROP_SCOPE_MISMATCH even if the caller labels the field.
- A committed, leased-out, grounded or laid-up unit cannot be double-booked; each exclusion has an enabling tool in the rejection data.
