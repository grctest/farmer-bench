# Stage 5: penalties (rotation-planner, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Effect | Evidence |
|---|---|---|---|---|
| Effective | `ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`, `rotationPathogenPressure`, `rotationWeedPressure` | `engine/crop-quality.ts` | daily quality, 0.72–1.05 clamp | source-verified |
| Effective | `zonedRotationPenaltyFactor` | `engine/field-history.ts:474`, consumed by `agronomy.ts:1507` | zone penalties reach live quality once | source-verified |
| Reachable (gap) | `continuousCornFactorForHistory` | `engine/yield.ts:62-86`, applied only when a 4th `rotation` arg is supplied | never passed at harvest | source-verified |
| Dormant | `rotationPenaltyForZone`, `plantingRotationQuality`, `withPlantingHistoryQuality` | `crop-zones.ts:1109`, `field-history.ts:567,589` | no external caller | source-verified |

## Trace

Tight-rotation pathogen/weed factors, root-crop intervals and acre-weighted zone penalties reach daily quality through `refinedRotationQualityFactor` and the live `zonedRotationPenaltyFactor` (`agronomy.ts:1507`). Field and zone paths agree through the shared `rotationAcceptance` thresholds (`:420`, `:578`). The separate continuous-corn **harvest ceiling** is not applied: `harvestedYield` (`yield.ts:75-86`) calls `continuousCornFactorForHistory` only when the optional fourth `rotation: HarvestRotationContext` is supplied, and the live harvest caller passes three arguments (`crop-completion-harvest.ts:539-543`) — R-02 (High). No double-count was found on the live path.

Finding link: [R-02](../findings-and-fixes.md#r-02--the-live-harvest-path-drops-the-continuous-corn-ceiling-context).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) R-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
