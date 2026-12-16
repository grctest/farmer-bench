# Stage 7 — Profit and repeatability

Verdict: **not verifiable** by run; **negative within one horizon** by source arithmetic
Evidence: source-verified arithmetic; no runtime probe.

## Question
Do avoided losses exceed control/response costs in a 365-day season?

## Source arithmetic (source-verified inputs)
- Full control capex: lighting 180,000 + alarm 260,000 + lock 45,000 + GPS 120,000 = 605,000 cents, plus 1,200/patrol and 800/investigation.
- Best deterrence without a camera: (1−0.2)(1−0.28)(1−0.12)(1−0.22)×0.9 ≈ 0.356 (floor 0.05).
- With a serviced powered camera the starting factor is 0.25 → ≈ 0.089.
- Max avoided loss per high-severity theft: 25,000×(1−0.089) ≈ 22,775 cents (camera), 25,000×(1−0.356) ≈ 16,100 (no camera).
- Payback for the full set therefore needs ≈27 high-severity thefts in one year with a camera, or ≈38 without. Lock alone (45,000c, factor 0.88, saves ≈3,000/event) needs ≈15 events.

## Why this is an economic finding, not a technical one
The loop is technically live and repeatable, but unless theft events are far more frequent than one or a few per year, the controls cannot repay inside 365 days. The exact theft event probability is a catalog/event-system input that I did not enumerate in this audit, so I state the required break-even event counts rather than a final probability.

## Verdict
Economic viability: **not established; likely negative within one horizon for the full tree**. Technical support: partially functional.
