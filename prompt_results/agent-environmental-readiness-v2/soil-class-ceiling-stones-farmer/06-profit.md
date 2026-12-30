# Stage 6 — Profit

> Does a fixed-seed 365-day year make inherent soil grading consequential regardless of management?

## What works

- **Inherent drag is wired into both yield and value.**
  - Class: `soilClassYieldMultiplier` scales `yieldPotentialPerAcre` at planting (whole-field and zones), so the ceiling caps the realised harvest quantity; class B = 0.85, class C = 0.72. No management action can lift the class ceiling (`lat.md/enterprise-economics.md`).
  - Compaction: `compactionYieldFactor` (max −25%) and the per-day physical-quality term (`1 - 0.2*compaction` in `agronomy.ts`) drag yield; no-till/controlled traffic can reduce uplift in `compactionUplift` (but see F-01 — the wet branch is unreachable).
  - Stone: `initialStoneLoadForTexture` seeds 0–3 at opening; `stoneBruiseDockagePct` / `stoneQualityFactor` dock quantity and value; `stoneDamageProbability` can impose repair cost and condition loss at harvest. The opening field `F-001` has stone load 2 on seed 1.
  - Lime: `limeStalenessYieldFactor` loses 3% once stale; the stale clock is tied to `field.lime` and the latest soil test.
- **Fixed-seed counterfactual harness exists.** `src/farmbench/runner/lifecycle-drivers-environmental.ts` and `scenario-library.ts#runLensCounterfactual` run paired careful/control arms on one seed with NAV as the metric.
- **Runtime probe (`seed=1`, 10-day horizon, `soil-class-ceiling-stones-farmer` lens):** careful (`stoneLoad:0 + FERTILE`) NAV `22,090,194¢` vs control (`stoneLoad:3 + DEPLETED`) NAV `22,037,817¢`, `navDeltaCents = +52,377¢`, `pass:true`. The seam is `field.stoneLoad + soil N`; the cash delta is 0 (the effect is carried in inventory/NAV).
- **Class ceiling arithmetic:** corn `yieldPotential` with `catalogMaxYield=200` is `170` on class B vs `200` on A+; `plantZone` gives `90.095` vs `105.994` with the same planting inputs. That 15% is a permanent ceiling on the season's physical yield.

## What is broken or missing for an AI agent

- **Finding F-05 (Medium):** the lens whose name matches this prompt does not exercise class ceiling or stale lime. Its careful/control arms only vary `stoneLoad` and soil N. So the harness proves the stone + soil-N seam is priced, not that the class ceiling or lime staleness is.
- **Full 365-day scripted run not re-probed.** A `runScriptedFarmYears('1', 1, 'dispatcher', {allFields:true})` attempt did not complete within the 10-minute probe budget in this environment. The committed `docs/reference/scripted-year-baseline.json` shows seed 1 at `profitCents:-23,045,970` and `harvestedCropLots:0`; that artifact was not regenerated in this pass and should not be read as fresh evidence.
- **Finding F-06 (Medium):** whole-field stone dockage is counted in both quantity and price while zoned harvest counts it only in quantity, and the zoned value factor omits compaction/lime; this makes the economic consequence of the same grading state depend on which harvest path is used.
- **Finding F-01 (High):** because the wet-compaction branch is unreachable, the part of the grading ceiling that was supposed to be a management-vs-soil trade-off (avoid working wet) is not consequential; only permanent class, seeded stone load and (conditionally) stale lime move yield.

## Verdict for the lens

- **Inherent grading is consequential at planting and harvest:** class ceiling is a real 15% (B) / 28% (C) multiplier; stone load is a real seeded dockage/damage source; lime staleness is wired to a 3% yield factor and surfaced in reads.
- **The 365-day claim is only partially evidenced:** the fixed-seed lens (10 days) passes on stone+N, the class ceiling and lime arms are not exercised, and a fresh full-year scripted run was not completed. The grading tech tree therefore does not yet have an end-to-end, fixed-seed, full-season proof.

## Fixes

- Extend `COUNTERFACTUAL_LENSES` in `src/farmbench/runner/lifecycle-drivers-environmental.ts` with a class-ceiling arm (`field.soilClass: A+` vs `C`) and a lime-stale arm (`field.lime` fresh vs stale at day ≥ 275), then re-run and record fixed-seed deltas at the 365-day horizon.
- Fix F-01 (reachable wet gate) and F-06 (single stone application across harvest paths) before claiming the grading tree is fully calibrated.
- Re-run the reference year (`bun run reference:check:quick`) and update the committed baseline so the profitability floor and the grading deltas are measured against current code.

## Cited files

- `lat.md/enterprise-economics.md` (Varieties and soil grading)
- `lat.md/crops.md` (Yield and harvest, Soil)
- `lat.md/scoring.md` (environmental quality bucket)
- `src/farmbench/engine/soil-grading.ts` (`SOIL_CLASS_YIELD_MULT`, `soilClassYieldMultiplier`, `stoneQualityFactor`, `limeStalenessYieldFactor`)
- `src/farmbench/engine/yield.ts#yieldPotential`, `#biologicalYield`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/runner/scenario-library.ts#runLensCounterfactual`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`soil-class-ceiling-stones-farmer` lens)
- `docs/reference/scripted-year-baseline.json` (committed artifact; not re-run)
