# Stage 4: zone blocks

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Zoned realism spray creation | spray_field with zones/zoneId | `acresForZoneCreate` resolves zone acres; blocks checked per zone | `checkZoneSprayBlocks` uses per-zone `zoneSpray` annual rates | Dispatch binds machine/operator; commit per zone | zone commit bit idempotent (`scheduler/zone-commit.ts`) | zone blocks carry zoneId + reason | n/a | registry-work-order-zones.ts:213, work-order-label-checks.ts:347 | source-verified |
| Whole-field standard spray | spray_field | `checkStandardSprayBlocks` wraps `checkZoneSprayBlocks` with `targetZoneIds:[field.id]` | Same legal-mirror code path | Scheduler dispatch unchanged | field-level `sprayRateByProduct` | field-level block | n/a | work-order-label-checks.ts:497-513 | source-verified |
| Creation/activation parity | spray_field then activate_work_order | Both re-derive capacity from state | Activation rechecks machine capability and operator qualification | `runScheduler` owns progress | `ResumeConditions`, pause/cancel invariants | activation hints on proposals | fuel/wear posted once | registry-work-order-activation.ts:129, scheduler/index.ts | source-verified |
| Per-zone annual rate state | n/a | zonePlots from `field.zoneSpray` | annualAppliedLbPerAcre uses plot rate, falls back to field rate | n/a | `field.zoneSpray` per product | n/a | n/a | work-order-label-checks.ts:406-473 | source-verified |

## Complete source trace

Creation calls `checkZoneSprayBlocks` only when `state.runConfig?.rulesetId === "realism_v1"` and an explicit zone list was supplied; `checkStandardSprayBlocks` always runs, wrapping the same checker with the field id as a pseudo-zone. Both consume the identical `legal` context object from `sprayLegalContextWithBuffer`, so legal-mirror parity is structural. Activation (`activateOperationWorkOrder`) re-derives capacity and checks machine capability rather than re-running the label gate; the scheduler owns progress and zone commits. Zone acres are resolved by `resolveZoneRequest` with `field.zones` precedence (L-04).

## Stage findings

- L-04: shared zone id resolves the realism seam first.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
