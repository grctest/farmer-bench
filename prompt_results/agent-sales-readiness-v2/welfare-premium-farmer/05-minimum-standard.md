# Stage 5 — Minimum standard

**Question:** trace `WELFARE_MINIMUM_STANDARD`; is falling below it enforced on
delivery?

## What the source shows

- The constant is `50` in `src/farmbench/engine/livestock-constants.ts` and is re-exported by `livestock-welfare.ts` and `livestock-processing.ts`.
- Enforced at:
  - `livestock-processing.ts#processorDeliveryAcceptance`: `welfareScore < DELIVERY_WELFARE_FLOOR` (50) adds `welfare below processor floor` and rejects the load before any head/value is removed;
  - `livestock-health.ts` (sale-gate reasons include `WELFARE` when below 50);
  - `herdWelfare().meetsMinimumStandard` for readouts and the processor slot gate.
- Non-processor live and cull outlets can still settle below 50 with the welfare discount rather than a universal minimum, as lat.md states.

## Verdict

**Works.** The standard is a hard gate at the processor/delivery path and a welfare-flagged gate elsewhere, not a display label.

## Evidence

Source-verified: `engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`,
`engine/livestock-processing.ts#processorDeliveryAcceptance`,
`engine/livestock-health.ts`.
