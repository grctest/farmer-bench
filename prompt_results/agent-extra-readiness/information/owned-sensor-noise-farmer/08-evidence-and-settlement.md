# Stage 8 — Evidence (fixed-seed A/B, pure-function level)

Fixed-seed probes show fidelity change plus scoring wiring; a full dispatcher A/B was not run. [runtime-probed]

- Irrigation A/B (field water 20 mm, capacity 100 mm, seed `'1'`): no sensor → `noiseMultiplier 1, confidencePct 0, observedMoistureMm 21.8`; soil probe → `noiseMultiplier 0.82, confidencePct 18, observedMoistureMm 21.5`. `advisedMm` stayed at the 50 mm cap in this state — finding F2. [runtime-probed]
- Forecast A/B shown in stage 6: band `{2.4,5,7.6}` → `{3.7,5,6.3}`. [runtime-probed]
- NAV wiring: `scoring.ts:589` + `:233-239`; cash debit: `info-common.ts:55-81`. [source-verified]
- No full 365-day dispatcher A/B committed: Bun is absent in this environment and no live model provider is authorized (root `README.md`). [source-verified] [committed-artifact]

Verdict: purchase is not cosmetic; advice value and confidence bands move, capital is scored.
