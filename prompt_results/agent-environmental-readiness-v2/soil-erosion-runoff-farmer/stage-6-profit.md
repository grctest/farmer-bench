# Stage 6 — Profit

**Verdict: COST IS REAL, PROFIT PROOF IS NOT.**

- Conservation choices are consequential: no-till cuts the erosion multiplier to 0.25 (`tillage-policy.ts:46-52`), cover and residue lower both erosion (`soil.ts:1129` protection term) and P/K transport (`:1271`); runoff complaints lower community standing (`community.ts:179-186`) which feeds terms (`community.ts:129-141`). All are settled through real state.
- No published fixed-seed season attributes profit to an erosion-aware strategy. `docs/reference/scripted-year-baseline.json` seed 1 is `profitCents: -20105289`, `profitable: false`; root `README.md:3-5` disclaims it as an AI/playability proof. **Source-verified from committed artifacts; no runtime probe run here.**
- Because the nightly soil debit is capped at 0.2% (`agronomy.ts:1032`), the one-season P&L signal from erosion may be dominated by other costs even though the externality is live.

**Fix:** publish a deterministic erosion-aware vs conventional counterfactual under a fixed seed, and fix the observation runoff mismatch (stage 3) first so the agent can price the choice correctly.

Design intent: `lat.md/design-decisions.md#Evidence over claims`.
