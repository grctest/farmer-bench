# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward high-radiation years and punish low ones, or is solar revenue cosmetic?

Evidence class: source-verified absence plus committed artifact. Runtime: not re-probed.

## What exists

- Energy revenue does reach cash and NAV: settlement posts to `cash` (`src/farmbench/engine/diversified-enterprises.ts:939-963`), and the structure's resale value plus the decommission payable enter NAV (`src/farmbench/engine/scoring.ts:25-29` imports `energyCapacityFactor` for the power bucket; structure resale is priced by the structures bucket).
- The `powerContinuityCents` component of the environmental quality bucket prices `power.availabilityFactor` (`src/farmbench/engine/scoring.ts:718-722,569-571`), which is what the persona lens varies.

## What is broken or missing

1. **The persona counterfactual is not a solar or energy-revenue comparison.** This persona is registered as `powerLens('solar-radiation-generation-farmer', 'power availabilityFactor', 1, 0.5, ['sunny', 'low-radiation'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1006-1012`). `powerLens` (`:609-646`) sets `extendedSystems.power.availabilityFactor`, adds one automation asset and rewrites one electricity inventory lot (80,000 vs 10,000 c). It never touches solar radiation, an energy site or energy settlement. The arm labels `sunny`/`low-radiation` are not what the transform changes. SR-03.
2. **No 365-day solar/energy run exists.** The scenario library has no energy scenario and the lifecycle drivers have no energy loop (`src/farmbench/runner/scenario-library.ts`, `src/farmbench/runner/lifecycle-drivers.ts` - no `energy`/`solar` matches). The published 365-day reference (`docs/reference/scripted-year-baseline.json`) is a crop-and-layer script with no energy sites. So "does a high-radiation year pay more" is not measured anywhere.
3. **The one-season economics are negative by construction** (see [6-payback.md](6-payback.md)): capital 900,000 c/acre vs ~119,000 c/acre revenue, so the benchmark horizon cannot show energy profit. A radiation-aware profit comparison would need to be a multi-year or terminal-NAV test, or the benchmark would only ever show a loss.

## Verdict

Unmeasured and, at one year, structurally unprofitable for energy capital. The lens that is supposed to represent this farmer prices power availability and a static electricity lot, not sunlight or energy contracts. "Solar revenue is cosmetic" cannot be refuted from the current artifacts.

## Fixes

- Replace the persona lens with one that varies `energySites[].capacityKw` (or the solar series) on a state with a converted field, so the counterfactual prices metered energy.
- Add a fixed-seed multi-year driver (or a terminal-NAV year) that converts a field, settles each year, and asserts that a high-solar seed earns more than a low-solar seed - and publish the artifact.
- If the benchmark stays one year, state explicitly that energy is a capital asset whose value is terminal resale plus first-year revenue, and assert that NAV price rather than profit.
