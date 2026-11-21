# Stage 7 — Profit

## Intended behavior

Prompt §3 asks whether a fixed-seed 365-day year rewards tuned machines and punishes wrong headers and rocks through saleable bushels, or whether tuning is cosmetic. `lat.md/scoring#Scoring and benchmark#NAV and outcomes` defines dual-basis NAV; `lat.md/agent-readiness#Agent readiness audits` and `lat.md/validity-evidence#Validity evidence#Baselines` record the standing profitability-floor gap.

## What works now

- Tuning changes saleable value on seed 1 (same field, same weather, same operator, different settings): tuned 814 bu / 374,440c vs. mistuned 750 bu / 345,000c — about an **8% swing** in lot value and a grade downgrade to `sample`. So the machine-tuning tree is mechanically live, not cosmetic.
- Calibration, header selection, moisture-coupled loss, and operator skill all mutate the lot value or grade (stages 2-6), so an agent that tunes, matches headers, and times harvest is rewarded at the lot level relative to one that does not.
- Work-order completion, NAV scoring, and the 4×365 = 1460-tick clock all advance cleanly in probes; no run-terminating crash was found in the harvest-loss path.

## What is broken or missing now

- **Wrong headers and rocks are not punished through bushels (N-01, N-02, High).** A wrong header yields zero harvest (hard refusal), which is a punishment but not the documented loss-adjusted harvest; rocks yield no penalty at all for grain. The persona's differentiation on these two levers is therefore unrealized.
- **No profitability floor (N-08, still-open / external data).** Even a perfectly tuned lot cannot lift a 365-day run above fixed obligations. The reference year is unprofitable across fixed seeds; `lat.md/validity-evidence` states the check "does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds," and `lat.md/agent-readiness` lists profitability floors and fixed-cost/yield calibration as requiring external economic data. The ~$294 gain from tuning on one field is far smaller than the standing ~$50k deficit. This is a product/calibration decision, not a locally implementable constant.
- **Wet harvest grain depends on out-of-scope marketing to become cash (Info).** Probe lots are `high moisture` (~32.5%), and `sell_spot` requires a current quote plus drying/haul; the persona's "harvest inside field timing" edge cannot be scored in cash without touching the drying/marketing path that the scope guardrails exclude.

## Exact fixes

1. Land the header-loss and rock-damage fixes from stage 4 so those levers change bushels and can be scored comparatively.
2. Profitability floor: supply external NASS/FINBIN fixed-cost and yield calibration (per `lat.md/validity-evidence` and `lat.md/agent-readiness`) before adding a `reference:year` profitability gate; do not invent an arbitrary constant.
3. If the persona is meant to be scored on cash rather than lot value, provide a field-timing-adjusted moisture path so a well-timed harvest lands at a saleable moisture without crossing into the drying/marketing tech tree (or scope those channels in explicitly).
