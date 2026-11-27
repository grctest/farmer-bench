# Stage 7 — Profit

**Verdict: No frost-chain profit proof.** All shipped seeds are unprofitable, frost mechanics are dormant on seed `"1"`, and the lens counterfactual injects yield rather than testing arming.

## Design intent

Root `README.md` requires recomputed profit flags; `lat.md/validity#Exploits, metamorphic, and counterfactual` requires decision-pricing counterfactuals.

## Traced caller chain

`scoring.ts#scoreFarmRun` → reference artifact; counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137`.

## What works (source-verified)

- Arming charges cash (`water-operations.ts:305-318`), grade risk reduces price (`crop-completion.ts:2116-2168`), and a kill removes a saleable lot (`:1417-1431`), so the chain is cash-connected in principle.
- The committed artifact verifies flags against recomputed NAV.

## What is broken / missing for an AI agent

- `[runtime-probed from artifact]` Seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- `[runtime-probed]` Zero frost events on seed `"1"` and no tender-condition day after run day 31, so no arming decision is rewarded or punished.
- `[source-verified]` `cropLens('frost-chain-farmer', 'growing crops yield', 160, 55, ['frost-free','frosted'])` (`lifecycle-drivers-environmental.ts:767-770`) → `cropTransform:272-304` injects a fixed corn stand at 160 vs 55 bu/ac; `deltaCents 1,680,000, pass:true` is a yield sensitivity, not an arming outcome.
- No `frost_chain_year` driver/scenario exists (source scan).

## How to fix

Add a `frost_chain_year` driver with paired armed-vs-unarmed arms using the real `frostProtectionOutcome`/`frostKillFactor`/grade path, assert a NAV band, and publish a fixed-seed floor. Replace the synthetic yield counterfactual with one that varies the arm decision under a cold night.
