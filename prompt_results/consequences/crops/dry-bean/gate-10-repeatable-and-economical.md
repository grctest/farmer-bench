# Gate 10 — Repeatable and economical

**Verdict: Partially functional (source-verified).**

A second season on the three-year Sclerotinia rotation terminates without a
harness fault: the field history row is written, the rotation interval
(`ROTATION_INTERVAL_YEARS.dry_bean = 3`) is respected, and the unharvested
marker survives. What is missing:

- **F5 (Medium)** — `dry_bean` has no `REPLANT_TRIGGERS`,
  `CALIBRATED_PLANTING_WINDOWS` or `FLOWERING_HEAT_RULES` entry, so a thinned
  stand is never offered a replant and the calibrated late-planting curve is
  replaced by the legacy slope.
- **F1 (Critical)** — the post-harvest drying/conditioning path is unreachable,
  so a wet dry-bean harvest cannot be repeated into a dry saleable lot in the
  second season either.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `plant_field`, `harvest_field`, `spray_field`, `get_replant_advice`, `get_field_status`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`. |
| Handler | `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry/observability.ts`. |
| Engine mutation | `crop-completion.ts#applyPlantCompletion`, `crop-completion-harvest.ts#applyHarvestCompletion`, `field-history.ts#withFieldHistory`. |
| Scheduler / Night caller | `tick.ts#runTick`; `carry-over.ts`; `scheduler/work-orders.ts`. |
| Persisted state | `field.fieldHistory` rotation rows, `field.cropStand`, `inventory[]` lots, `ledger`. |
| Observation / alert | `get_replant_advice`, `get_field_status`, `plantingWindowDeadlines`. |
| Recovery action | `plant_field replant`, `spray_field`, `terminate_crop`. |
| Buyer / disposal gate | `cropQualityRefusal`, `dispose_refused_lot`. |
| Ledger / NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`. |
| Source symbols | `timing-curves.ts#ROTATION_INTERVAL_YEARS`, `#REPLANT_TRIGGERS`, `#CALIBRATED_PLANTING_WINDOWS`, `#FLOWERING_HEAT_RULES`, `#calibratedPlantingCropForCrop`; `field-history.ts#rotationPathogenPressure`; `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`. |
| Evidence class | source-verified |

## Guard paths and economics

- **Guard paths fail safely.** Missing `dry_bean` keys fall back to neutral
  values (`hasReplantTriggerForCrop` false; `calibratedPlantingCropForCrop`
  null; `floweringHeatGroup` undefined) instead of throwing — so a repeat
  season runs without a harness fault.
- **Support cost is separate from viability.** Spray, seed, fuel and drying
  costs are posted through the ledger; the engineering-support verdict above is
  independent of the economic viability of a dry-bean enterprise.
- **Three-year rotation.** A sunflower → dry bean sequence produces
  `rotationPathogenPressure` from the host group, decaying over
  `ROTATION_INTERVAL_YEARS.dry_bean = 3`; the pressure does not latch.

## Repeated-run observations (source-derived)

- On year 2, `rotationPathogenPressure` is computed from the year-1
  `fieldHistory` row (host-group aware) and applied through
  `refinedRotationQualityFactor`; no reset.
- A previously unharvested stand applies
  `unharvestedCarryoverFitnessFactor` (floor 0.82) to year-2 planting fitness.
- `FINAL_PLANTING_DAYS.dry_bean = 170` (Jan-DOY) is unchanged across years.
