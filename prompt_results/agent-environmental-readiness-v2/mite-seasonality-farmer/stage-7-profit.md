# Stage 7 — Profit

**Prompt requirement:** does a fixed-seed 365-day year reward seasonal mite timing and punish neglect/mistiming, or are mites cosmetic?

## What works

- Consequences exist in principle: treatment costs 800¢ plus a dose and a 56-day harvest delay; forced treatment destroys honey value and docks standing (18-point effective residue penalty); mites add up to ~0.25 extra winter-loss share; standing affects honey price premium and channel capacity (`apiary-quality.ts:423-454,813-843`).
- NAV includes honey grade (`scoring.ts:343-349`, 20,000¢ book per colony) and standing (`scoring.ts:330-341`), so mite-driven residue/grade changes reach book value.
- The reference-year artifact enforces published profitability flags against recomputed profit (`README.md:3-5`; `docs/reference/scripted-year-baseline.json` seeds 1/2/3 = −470,673 / +883,993 / +1,511,275 cents).

## What is broken / missing for an AI agent

- **No fixed-seed mite experiment exists.** `apiary_season_loop` only inspects (`runner/lifecycle-drivers.ts:765-772`); the scripted reference has no apiary (`scenario.ts:501`); `docs/reference/scripted-year-baseline.json` has no Varroa/treatment mechanic scenario.
- Because the 0.5 damage gate is unreachable (stages 2/5), treating changes cash mainly by −800¢ and 56 days of lost harvest, while neglect costs ~0.10 extra winter loss on ~0.4 mites. With hive value 25,000¢, that expected extra loss is larger than the dose, so a probabilistic edge exists — but it is not demonstrated by any published counterfactual and is invisible to agent feedback (no projected NAV impact).
- Forced-treatment standing inconsistency (stage 4) means documented and effective consequences disagree, so an agent optimizing from the tool result optimizes the wrong number.
- README profit figures differ from the committed baseline (doc drift).

## How to fix

1. Add a `mite_response` lifecycle driver plus treated-vs-neglected seed-1 counterfactual asserting a threshold crossing, lower winter survivors and lower terminal NAV in the neglected arm.
2. Add a reference-year mechanic scenario for Varroa treatment economics.
3. Resolve the standing-penalty inconsistency before publishing the counterfactual.
4. Align README profit numbers with the artifact.
