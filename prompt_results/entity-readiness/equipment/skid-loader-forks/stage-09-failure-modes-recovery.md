# Stage 9 - Failure modes and recovery

Verdict: **Partial** (source-verified).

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

Guards live in `machine-capability.ts`, `registry-work-order-activation.ts`,
`machinery-configure.ts`, `registry/machinery.ts`, `machinery-repair.ts`;
rejections return the input state (or a paused order), and
`src/farmbench/runner/dispatcher.ts` asserts invariants on the result.

## Gaps

- `EQ-M1`: the missing-attachment guard is satisfiable by a label.
- `EQ-H2`: no bound-machine capability check.
