# Stage 13 - Failure modes and recovery

Verdict: **Partial** (source-verified). Each guard is specific and non-destructive, but two advertised operations fail silently rather than loudly (`cut_flowers` no-op and cooler over-capacity accepted).

## Evidence matrix

| Failure | Rejection | Recovery | Class |
| --- | --- | --- | --- |
| Seven-day lead not cleared | `MACHINE_NOT_DELIVERED` with available day/year | wait | source-verified |
| Out-of-scope crop | `IMPLEMENT_INCOMPATIBLE` / `CROP_SCOPE_MISMATCH` with `configure_machine` | configure | source-verified |
| Combine substitute | flower scope gate refuses grain headers and non-flower entries | configure a flower cutter | source-verified |
| Mud / forced pass | work window and wear paths; `trafficOverride` is a priced forced path | wait or accept priced wear | source-verified |
| Frost | work-window/temperature gates; cold-start refusal for the tractor | refuel/wait | source-verified |
| Rain on bloom | quality consequence (not a hard refusal) | cut earlier | source-verified |
| Full cooler | `COOLER_FULL` from capacity gate is advisory only; settlement only checks existence/serviceability | sell/expand cooler | source-verified (**partial**) |
| Missing/unqualified crew | `postFlowerCutLabour` reason; scheduler qualification refusal | hire/train | source-verified |
| Dry tank | `FUEL_EMPTY` / paused "tank dry" | `refuel` | source-verified |
| Grounded machine | `MACHINE_OUT_OF_SERVICE`; order paused | `repair_machine` | source-verified |
| Overdue service | `DUE_SERVICE` | `schedule_maintenance` | source-verified |
| Cold start | `COLD_START_REFUSED` | winter diesel | source-verified |
| Rejected quote/sale | quote error / `SALE_REQUIRES_LIEN_RELEASE` | `pay_off_lien`/`release_lien` | source-verified |
| Half-applied cut | not observed: completion writes are a single state transform and invariants run post-invoke in `src/farmbench/runner/dispatcher.ts` | - | source-verified |

## Trace

Guards in `machine-capability.ts`, `registry-work-order-activation.ts`,
`machinery-configure.ts`, `registry/machinery.ts`, `machinery-repair.ts`,
`lender.ts`. Rejections return the input state or a paused order.

## Gaps

- `FC-H1`: a `cut_flowers` order reports success but performs nothing (silent no-op).
- `FC-M1`: an over-capacity cut is accepted at settlement.
