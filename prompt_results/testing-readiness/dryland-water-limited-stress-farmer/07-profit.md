# 07 — Profit survivability of a dryland year

**Docs:** `lat.md/enterprise-economics.md`, `lat.md/land-water.md`. **Source:** `engine/soil.ts#waterStress`, `engine/yield.ts#etDeficitYieldFactor`, `engine/water-rights.ts`, `engine/insurance-engine.ts`, `observe.ts#buildObservation`, `dispatcher.ts#availableToolsForState`. Evidence `S` (contract only; not runtime-probed end-to-end).

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Drought-tolerant crop choice | crop catalog + observation expose options | source-guarded |
| Obtain right / test well / schedule within cap | all tools registered and reachable | source-guarded |
| Insurance fallback | `preventedPlantingCentsForCrop` registered | source-guarded |
| Every path a dead end? | no source-level forced-terminal path found; yield stress is bounded, insurance available | source-guarded |

## Verdict

**NOT RUNTIME-VERIFIED.** A seeded tight-right/low-well scenario was not executed (no `bun`), so the realised NAV/outcome is not reported. No unwinnable configuration was found by source inspection; this is a contract-level verdict, not a profitability claim.
