# Stage 4 — Zone blocks

Whole-field `standard` and zoned `realism_v1` creation/activation, target-zone validation, per-zone annual-rate state, field-stage fallback, buffer geometry and legal-mirror parity.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `spray_field` accepts `ZONE_SCOPE_PROPERTIES` (`field-work.ts:362`) |
| Reachable | Pass | zones validated against `field.zoneSpray` by id lookup (`work-order-label-checks.ts:432-434`, `:465-466`) |
| Executed | Pass | `checkZoneSprayBlocks` per zone, `checkStandardSprayBlocks` for whole field (`registry-work-orders.ts:2040-2084`) |
| Effective | Partial | activation re-check rebuilds legal context from caller args only (finding L-A) |
| Observable | Pass | blocks returned per `zoneId` + `reason` |
| Settled | Partial | per-zone annual rate read from `plot.sprayRateByProduct`; commit updates per zone (stage 6) |
| Repeatable | Partial | same gate helper used at creation and activation, different inputs |

## Per-stage trace

- **Tool / schema:** `spray_field` with zone scope.
- **Registration / availability:** `fieldWorkToolEntries`.
- **Handler:** `checkZoneSprayBlocks` (`work-order-label-checks.ts:363`) and `checkStandardSprayBlocks` (`:514`).
- **Engine mutation:** none in the checker; order creation follows.
- **Scheduler / Night caller:** `activateOperationWorkOrder` re-runs `checkStandardSprayBlocks` (`registry-work-order-activation.ts:725`).
- **Persisted state / invariants:** zone plot annual rate (`sprayRateByProduct`), field plant-back stamp (`plantBackAppliedDay/Year`, `plantBackRequiredDays`), field `distanceToWaterM`, `field.rei.untilTick`.
- **Observation / alert:** block list in the tool result.
- **Ledger / NAV:** none at this stage.
- **Source symbols:** `[[src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks]]`, `[[src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks]]`, `[[src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder]]`.
- **Evidence class:** source-verified.

## Key observations

- Per-zone annual applied rate is `plot?.sprayRateByProduct?.[productId] ?? fieldAnnualApplied` (`work-order-label-checks.ts:489-490`). Per-zone stand is not yet modelled; the field stage is used for every zone (`:431`).
- Plant-back is state-aware at creation: caller `plantBackElapsedDays` wins if supplied, otherwise the field stamp is converted to elapsed days (`:440-446`). A caller can therefore shorten an active interval by supplying a large number.
- Buffer uses `legal.distanceToSensitiveM` first, then `field.distanceToWaterM` (`:426-427`); `legal.bufferM` replaces the product label buffer (`:459-461`).
- At activation the legal context is assembled **only** from `args` (`registry-work-order-activation.ts:711-724`), so the creation-time state derivation is not reproduced; see finding L-A.

**Stage verdict: Partially functional.**
