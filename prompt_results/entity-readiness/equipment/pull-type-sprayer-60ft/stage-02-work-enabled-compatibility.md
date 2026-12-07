# Stage 02 - Work enabled and compatibility

**Stage question:** Must a `spray` order bind the sprayer, a >=75 hp tractor, an operator and a labelled chemical; is the horsepower floor enforced with a specific code; is attach/switch 0.5 h charged; is there no shadow registration; can the boom work unattached, without chemical or without a crop?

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
| 75 hp floor | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (896-910) | source-verified | Confirmed |
| Capability gate | same (911-922) | source-verified | Confirmed |
| Attach 0.5 h | `#ATTACH_SWITCH_HOURS` (761); `registry-work-order-activation.ts` (1131-1147) | source-verified | Confirmed |
| Chemical requirement + certifications | `src/farmbench/tools/registry/field-work.ts` spray description (line 357) | source-verified | Confirmed |
| Single `spray` registration | `machineryToolEntries` + field-work registry | source-verified | Confirmed |
| Activation rejects mismatch | `src/farmbench/tools/registry-work-orders.ts` (2556-2600) | source-verified | Confirmed |

## Trace

`activate_work_order` -> `activateOperationWorkOrder` -> `checkMachineConfigure` -> stamp attachment/switch. Booking -> label checks -> certifications (`sprayer_applicator`, `wps_handler`, `spray_hand`).

## Source-verified specifics and gaps

- The power/capability gates and the chemical/label prerequisites are live (source-verified). No gap.
