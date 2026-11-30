# Stage 7 — Profit

**Verdict: Pressure is consequential; season reward is a proxy.**

## Design intent

A fixed-seed 365-day year should reward wetness-aware disease control and punish neglect through yield, per the persona brief.

## What works

- [source-verified] Infection pressure reaches `fieldPestQuality` (`agronomy.ts:1150-1164`) and the quality/yield debit is settled at harvest; the greenhouse factor is also priced (previous Y-03 remains resolved).
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts:781-786` registers a `humidity-leaf-wetness-disease-farmer` counterfactual lens so the scenario is scored in the runner matrix.

## What is broken or missing for the agent

- [committed-artifact] That lens is `cropLens(..., 'growing crops yield', 160, 65, ['dry-canopy','disease'])` — a fixed careful/control yield pair (`cropLens` at `lifecycle-drivers-environmental.ts:444-453`), not a real treated-vs-neglected counterfactual (Y-02). No seed-specific profitability floor is asserted for this persona.

## How to fix

- Derive careful and control yields from a paired run that toggles only fungicide/scouting timing under the same seed, and assert a positive net benefit for the careful arm at seed 1.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:781-786` still uses `cropLens(..., 160, 65, ['dry-canopy','disease'])`, an injected yield pair rather than a real treated-vs-neglected comparison (F1), and no seed-specific profitability floor is asserted.
