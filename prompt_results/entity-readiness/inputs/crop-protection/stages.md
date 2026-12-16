# crop protection SKUs - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and catalog
All gates pass. Five SKUs in `crop_protection.json`; per-litre pricing and positive rate are validated at order creation.

## Stage 2 - Purchase and inventory
All gates pass. Order debits cash once and delivers units; a rejected order posts nothing.

## Stage 3 - Application mechanics
Gates: E pass, R pass, X pass, F partial, O pass, S pass, P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Label gate evaluated | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | source-verified |
| Inventory debited on completion | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | source-verified |
| `rate_l_ac` bypasses the max-rate block | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| Annual max rate never enforced | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` | source-verified |

Finding PRO-1 (High): a caller can express the rate through `rate_l_ac` and skip the label max-rate block; `LABEL_RATE_EXCEEDED` is also unregistered. Fix: normalize every rate spelling before the block and register the code. Positive: an over-rate call is refused. Negative: a legal rate is unchanged.

## Stage 4 - Best and worst use
All gates pass. Over-application raises crop damage/carryover/resistance; proper rate/timing preserves efficacy.

## Stage 5 - Enterprise interaction
All gates pass. Efficacy, residue and resistance feed crop quality and the sale gates.

## Stage 6 - Observation and alerts
All gates pass. Sprayer hygiene card, label pre-flight and contamination rows.

## Stage 7 - Failure modes and recovery
Gates: E/R/X/F/O pass; S partial. `INCOMPLETE_TICKET` unregistered (PRO-2); caller-overridable expiry (PRO-6).

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed spray economics run executed.
