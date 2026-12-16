# Stage 3 — Gate checks

**Verdict: partially functional.** Creation routes through the real checker and per-zone blocks, but the caller controls some legal inputs and activation re-checks with weaker context.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `spray_field` (`field_work`, M/A/E) with `rate_l_ac`, product id and optional label/ticket args | source-verified |
| Reachable | pass | product must be crop_protection in L, in inventory; operator certs and spray specialty gated | source-verified |
| Executed | pass | `createSprayWorkOrder` (`registry-work-orders.ts:1791`) → `sprayLegalContextWithBuffer` → `checkZoneSprayBlocks`/`checkStandardSprayBlocks` → `applySprayLabelChecks` | source-verified |
| Effective | partial | blocks are the legal-mirror reasons; other reasons book and record violations; caller `bufferM` overrides the label buffer (LA-1) | source-verified |
| Observable | pass | `LABEL_VIOLATION` with per-zone `blocks`; priced warnings for booked cuts | source-verified |
| Settled/durable | pass | rejected booking returns the original state; accepted booking creates the order and consumes input at execution | source-verified |

## Trace

- Tool/schema: `spray_field` (`field-work.ts:370-381`); rate aliases `rateLPerAcre|rateLPerAc|rate_l_ac|rate`.
- Registration/availability: one entry; phase M/A/E; `availableToolsForState` domain gate.
- Handler: `createSprayWorkOrder`.
- Legal context: `sprayLegalContextWithBuffer` (`work-order-planning.ts:446`).
- Gate: `applicationViolationReasons` (`application-constraints.ts:1481`), `checkApplicationLabel` (519), `checkZoneSprayBlocks` (`work-order-label-checks.ts:325`), `isBlockingLabelReason` (275).
- Engine mutation: work order with `effectData.kind = 'spray_field'`; input consumption and field stamps at execution.
- Scheduler/Night: order runs through the scheduler; spray effects settle in `crop-operations.ts#applySprayWorkOrder` and `agronomy.ts`.
- Persisted state: order, `field.sprayRateByProduct`, `field.rei`, `field.plantBackAppliedDay/Year`, `zoneSpray`.
- Observation/alert: block list, priced warnings, violation records.
- Ledger/NAV: product inventory drawn at execution; drift complaints and efficacy affect yield.
- Symbols: `applySprayLabelChecks` (`work-order-label-checks.ts:64`).

## Notes

Authentication: `applicatorCertified` is true for the owner and for an empty operator id, otherwise requires `sprayer_applicator` on the worker. `spray_field` additionally requires `wps_handler` and the `spray_hand` specialty (activation gate). Caller timing values override derived ones at creation only when no state authority exists (`sprayLegalContextWithBuffer`), with the exceptions in LA-1/LA-3.
