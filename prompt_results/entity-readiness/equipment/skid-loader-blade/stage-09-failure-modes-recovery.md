# Stage 9 - Failure modes and recovery

Verdict: **Partial** (source-verified). Guards are specific and non-destructive, except that a
configured-but-unowned blade label satisfies the attachment requirement.

## Evidence matrix

| Failure | Rejection | Recovery | Class |
| --- | --- | --- | --- |
| Missing attachment | `IMPLEMENT_INCOMPATIBLE`, `configure_machine` | configure | source-verified |
| Unowned configured label | accepted (`EQ-M1`) | buy_machine (not required today) | source-verified |
| Mismatched sub-task | `WRONG_ATTACHMENT` at configure | configure | source-verified |
| Grounded machine | pause + `MACHINE_OUT_OF_SERVICE` | `repair_machine` | source-verified |
| Empty tank | `FUEL_EMPTY` / paused "tank dry" | `refuel` | source-verified |
| Breakdown | out of service + paused order | `repair_machine` | source-verified |
| Cold start | `COLD_START_REFUSED` | `refuel` winter diesel | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `pay_off_lien` -> `release_lien` | source-verified |

## Trace

Checks live in `machine-capability.ts`,
`registry-work-order-activation.ts`, `machinery-configure.ts`,
`registry/machinery.ts` and `machinery-repair.ts`; every rejection returns the
input state (or a paused-order state), and `src/farmbench/runner/dispatcher.ts`
runs `assertStateInvariants` on the post-invoke state.

## Gaps

- `EQ-M1`: missing-attachment guard can be satisfied by a label.
- `EQ-H2`: wrong machine type is never rejected.
