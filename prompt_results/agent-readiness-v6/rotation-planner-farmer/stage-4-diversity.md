# Stage 4: diversity (rotation-planner, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Consumer | Evidence |
|---|---|---|---|---|
| Exposed | `rotationDiversityIndex` | `engine/field-history.ts:161` | one external caller | source-verified |
| Effective (proxy) | `v6-rotation-diversity-farmer` | `runner/lifecycle-drivers-environmental.ts:1659-1666` (`proxyLens`, 160 vs 60 via growing-crop yield) | harness counterfactual only | committed-artifact |
| Effective | `refinedRotationQualityFactor` | `engine/crop-quality.ts` | consecutive/root/legume penalties; no diversity input | source-verified |

## Trace

`rotationDiversityIndex` publishes a diversity number from field history, but its only external caller is the `proxyLens` `v6-rotation-diversity-farmer` in the counterfactual harness (`lifecycle-drivers-environmental.ts:1659-1666`), which prices diversity through a careful/control yield transform. `refinedRotationQualityFactor` (`crop-quality.ts`) does not consume the index, so maximising diversity does not by itself change crop quality, yield or NAV in a live run (R-03, Medium). `lat.md/v6-remediation.md` and `CHANGELOG.md:16` mark the lane `proxy: true` (**committed-artifact**).

Finding link: [R-03](../findings-and-fixes.md#r-03--diversity-is-a-readout-with-a-scripted-proxy-consumer-not-a-settlement-path).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) R-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
