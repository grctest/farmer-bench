# Verification — sprayer-hygiene farmer

## What was verified

- Registry exposure and schema/alias parity for `manage_sprayer` and `spray_field` by
  reading `src/farmbench/tools/registry/sprayer-hygiene.ts`,
  `src/farmbench/tools/registry/field-work.ts`,
  `src/farmbench/tools/input-schema-fallbacks.ts:242`,
  `src/farmbench/tools/registry.ts:285`.
- Engine behaviour of `registerSprayer`, `cleanSprayer`, `disposeRinsate`,
  `notifyPollinators`, `inventoryPesticide`, `storageEfficacyFactor`,
  `contaminationFactor`, `recordContamination` by reading
  `src/farmbench/engine/sprayer-hygiene.ts` in full.
- Booking gate and label authority by reading
  `src/farmbench/tools/registry-work-orders.ts:1830-2176`,
  `src/farmbench/tools/work-order-label-checks.ts`,
  `src/farmbench/engine/application-constraints.ts:521-649,696-840`.
- Settlement/consumption paths by reading
  `src/farmbench/engine/crop-operations.ts:960-1318` and
  `src/farmbench/engine/agronomy-spray-efficacy.ts`.
- Caller search for `recordContamination|recordSprayResidue|sprayEfficacyMultiplier|pollinatorNoticeActive|contaminationFactor|sprayChangeoverRefusal|sprayResidueRefusal`
  (31 matches) and `uncleanOverride` (6 matches).

## What was NOT verified

- Runtime behaviour of any dispatcher path (not re-probed; no operator authorization).
- 365-day season outcome, profitability, and a second changeover/spray cycle.
- Night inspection lottery outcome magnitudes.
- Whether `storage.quantityL` is ever decremented elsewhere: no writer was found besides
  `registerSprayer`/`inventoryPesticide`; conclusions about H-36-2 rest on that search.

## rg queries used

- `recordContamination|recordSprayResidue|sprayEfficacyMultiplier|pollinatorNoticeActive|contaminationFactor|sprayChangeoverRefusal|sprayResidueRefusal`
- `uncleanOverride`
- `manage_sprayer|'spray_field'|spray_field:`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all findings (H-36-1, H-36-2, H-36-3, M-36-3, M-36-4, M-36-5, L-36-6) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | notes only (open findings H-36-1, H-36-2, M-36-3 carried from the prompt) |

## Fixed setup

seed 42, current ruleset, opening scenario `standard diversified farm`, horizon 365 days,
runtime **not re-probed**.
