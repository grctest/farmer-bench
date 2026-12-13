# Stage 12 - Failure modes

Stage verdict: **Fully functional** technically.

The four named failures are real and non-destructive, and recovery is a public tool.

## Trace

| Failure | Outcome (source-verified) |
|---|---|
| Label violation | Recorded `ComplianceViolation` for the inspection lottery; legal-mirror cuts refuse the order at booking with `LABEL_VIOLATION` and reasons (registry-work-orders.ts:2036-2085; work-order-label-checks.ts:200-260). Chemical is not consumed on a refused booking.
| Uncalibrated over-application | Applied rate and chemical bill rise, crop damage/carryover/resistance read the same rate (crop-operations.ts:860-900; machinery-system.ts:1264-1300). Recovery: `calibrate_machine` through the machinery tool.
| Drift complaint | Neighbour standing drops, notices name the neighbour, standing multiplier prices later dealings (crop-interventions.ts:360-430; community.ts:789-827, 918-980). Recovery: standing-repair actions in `manage_community`.
| Missed REI | Re-entry is refused (`REI` reason) while the field `rei.untilTick` is live; harvest inside the PHI is downgraded (work-order-label-checks.ts; crop-completion-harvest.ts:643-665).
| Uncertified worker | `NOT_CERTIFIED`/`SPECIALTY_REQUIRED` at activation (registry-work-order-activation.ts:322-490).
| No PPE | `PPE_REQUIRED` with `buy_ppe` (registry-work-order-activation.ts:491-520).
| High wind | `WIND_SPEED`/`DRIFT_OFF_TARGET` refused only under the strict policy; otherwise priced (SPRAY-02 context).

## Findings

None at Medium or above beyond those already recorded.
