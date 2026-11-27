# Stage 7 — Profit

**Verdict: No seeded light-driven profit proof.** The committed 365-day reference year is unprofitable on all three shipped seeds, and the lens counterfactual prices a synthetic yield injection rather than a light/thermal decision.

## Design intent

Root `README.md` states the scripted driver is a deterministic regression driver, not an AI evaluation, and that published profitability flags are checked against recomputed profit; `lat.md/scoring#NAV and outcomes` defines the NAV basis; `lat.md/validity#Exploits, metamorphic, and counterfactual` requires counterfactuals to price decisions without rewriting archives.

## Traced caller chain

Harvest lot → `crop-completion.ts:2203-2253` (`valueCentsPerUnit = base_price × settledValueFactor`) → sale → `scoring.ts#scoreFarmRun` → NAV/profit. Counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137` → `applyEnvironmentalLens` → `computeNav`.

## What works (source-verified)

- Harvest yield, grade and moisture reach inventory, cash and NAV (`crop-completion.ts:1662-1666,2245-2253`; `scoring.ts#scoreFarmRun`).
- `docs/reference/scripted-year-baseline.json` publishes per-seed attempts and verifies `profitable` flags against recomputed profit (`scripts/check-reference-year.ts`).

## What is broken / missing for an AI agent

- `[runtime-probed from committed artifact]` Seed `"1"` profit = **−20,105,289¢**, seed `"2"` = **−26,548,381¢**, seed `"3"` = **−13,077,812¢**; all three `profitable:false`. The persona's example seed cannot be made profitable by any light decision in the shipped driver.
- The `sunlight-day-length-farmer` counterfactual (seed `"3"`, `deltaCents: 1,600,000`, `pass:true`) is built by `cropLens(id, 'growing crops yield', 160, 60, ['long-days','short-days'])` (`lifecycle-drivers-environmental.ts:744-747`), whose `cropTransform` (`:272-304`) injects a synthetic corn stand with `biologicalYieldPerAcre = 160` vs `60` regardless of day length, GDD or solar. It proves NAV responds to a hardcoded yield, not that light pacing pays.
- No `sunlight_thermal_year` driver/scenario exists in `runner/lifecycle-drivers.ts` or `runner/scenario-library.ts` (source scan).

## How to fix

Add a `sunlight_thermal_year` driver plus a paired scenario that plants a vernalizing sensitive crop at contrasting sowing dates and asserts a NAV band from the real `gddForDay`/`vernalizationProgress`/`photoperiodFactor` path. Replace the synthetic `cropLens` arm with a lens-specific transform that perturbs day length/solar/GDD inputs and runs the season, and rebalance fixed costs or publish a calibrated-seed floor so at least one fixed seed rewards the light-aware plan. Keep `scripts/check-reference-year.ts` bidirectionally checking flags.
