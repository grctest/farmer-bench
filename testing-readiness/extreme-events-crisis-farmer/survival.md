# Survival

**Verdict: PARTIAL** — a fixed seed with baseline hazards ends solvent, but no small profit is demonstrated and extreme packs cannot be enabled to test survivability under them.

Design intent: the prompt asks whether a fixed seed with extremes can still end solvent with appropriate mitigation. Root `README.md:3-5` already states the benchmark is "not yet a complete, proven-playable scored benchmark" and the 365-day reference is evidence, not a profitability claim. `lat.md/validity-evidence#Validity evidence#Baselines` likewise calls the baseline "evidence, not a profitability guarantee"; `lat.md/scoring#Scoring and benchmark#NAV and outcomes` defines outcomes.

## What the code / runtime show

- Because extreme packs and compound campaigns are unwired ([event-lifecycle.md](event-lifecycle.md)), a "seed with extremes" is indistinguishable from the baseline catalog run on seed 1: 2 events recorded (`forage_failure` day 22, `breakdown` day 201).
- From `probe4-score-survival.ts`: after 365 `end_day`s, both the ignore-run and the mitigation-run resolve to `outcome: 'completed'`, `bankruptcyReason: null` (solvent), with `profitCents ≈ −5.42M¢` (about −$54k). Opening NAV 26,586,000¢; terminal NAV ≈ 21.16–21.17M¢. This agrees with `agent-readiness/implementation-status.md:181-183` (reference loses ~$50k/yr; no profitability floor because no seed clears one) and `agent-readiness-v2/risk-first-insurance-farmer/README.md:34` ("Solvent, yes. Profitable: not demonstrated").
- Mitigation made the outcome 7,500¢ worse (the barn-fire playbook cost), confirming that "appropriate mitigation" cannot improve the scored result — the only thing it changes is cash spent ([scoring.md](scoring.md)).
- The dispatcher bankruptcy gate is real (`src/farmbench/engine/scoring.ts#isBankrupt` / `bankruptcyReason` at `:824`, applied by the dispatcher), so insolvency is detectable; but a legitimate defensive season has no route to a small profit in the shipped economy.
- `lat.md/runner-scripts#Scripted runs and runners#Lifecycle drivers` claims calibrated score bands (`DRIVER_BANDS`) for drivers; those bands are measured on the crop script, which contains no insurance/incident/aid calls (v2 RF-7), so they cannot attest event-survival.

## Notices / actions / score effects

- Notices over the year are dominated by standing/not-event codes; event notices are the only `EVENT_*` ones. `buildObservation` caps observed notices at 100 (`observe.ts:27,829`), so real event/claim notices can be crowded out — v2 RF-10 also flags a nightly `NON_CROP_INSURANCE` notice flood.
- Actions available for survival (insurance, aid, incident containment, work windows) are all reachable through the dispatcher and do mutate cash/ledger, but none of them earn a score credit.
- Score effect: solvency is a binary outcome gate; profitability is purely NAV delta and stays negative.

## Classification and agent-readiness-v2 relevance

- **Partial**: solvent-but-unprofitable is confirmed, and extreme-pack survivability is untestable because the packs are inert.
- Cite `agent-readiness-v2/risk-first-insurance-farmer/stage-7-outcome.md` (RF-7 no driver/persona, RF-17 exploit, reference −$50k) and `agent-readiness/implementation-status.md` §Remaining work (fixed-cost/yield calibration needs external data). This audit's added point is that "survival with extremes" cannot even be staged: the scenario families labelled Derecho/compound disaster do not inject those hazards.
