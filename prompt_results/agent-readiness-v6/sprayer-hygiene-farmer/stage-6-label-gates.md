# Stage 6 — Label gates

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `field-work.ts#spray_field`, M/A/E | one entry | source-verified |
| Reachable | `product`/`rate`/`rateLPerAc` admitted (L-36-7 FIXED); catalog validation | source-verified |
| Executed | `work-order-label-checks.ts#applySprayLabelChecks/#checkStandardSprayBlocks`; `application-constraints.ts#checkApplicationLabel` | live gate | source-verified |
| Effective | rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back/resistance checks; specific reasons | source-verified |
| Observable | `buildObservation`, blocking codes | source-verified |
| Settled | reservation/activation/completion once; contamination debit missing (M-36-3) | source-verified |
| Repeatable | retry after clearing a block works | source-verified |

## Complete trace

Label/resistance authority is `CROP_PROTECTION_LABELS`, `stageAllowed`, `bufferMet`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray`; only current blocking reasons refuse (`BLOCKING_LABEL_REASONS`/`isBlockingLabelReason`). Caller underlying economics are ignored. No new finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`. Historical stage analysis above is retained; no runtime probe was run.
