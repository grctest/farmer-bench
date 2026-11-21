# Stage 8 - Profit

## Intended behavior

Over a fixed-seed 365-day year, clean equipment and legal applications should be rewarded (through avoided fines and preserved efficacy) while contamination and violations are punished, so that hygiene is an economical edge rather than decoration. `lat.md/scoring#NAV and outcomes` defines the dual-basis terminal value; `lat.md/validity-evidence#Baselines` documents the reference-year economics.

## What works now (probe/code verified on seed 1)

- Hygiene actions post real money: cleanout 4,000c (`CLEANOUT_COST_CENTS`), legal rinsate 1,500c, illegal detection fine 25,000c (`src/farmbench/engine/sprayer-hygiene.ts:36-41`); all post balanced `crop_protection`/cash entries through `pay` (`:141-165`). Probe P1/P2 confirmed the exact cash deltas.
- Violations have priced consequences: the Night inspection lottery applies `INSPECTION_FINE_CENTS` of 4,000-12,000c per sampled spray cut (`src/farmbench/engine/compliance.ts:715-738`), and probe P2 saw an `INSPECTION_FINE` notice after repeated off-label sprays.
- Contamination reduces realized crop quality/yield through `baseEfficacy: 1 - contaminationFactor(...)` at settlement (`src/farmbench/engine/crop-operations.ts:598-604`), so a contaminated field really produces less saleable output (bounded at 0.2 debit).
- A full 365-day seed-1 hygiene routine (register sprayer + legal rinsate weekly + phase clock) completes cleanly: 1460 ticks, outcome `completed`, profit -5,425,987c (probe `probe-year.ts`). No dispatcher throw, no invariant failure from the hygiene seam.

## What is broken or missing now

- **F-10 HIGH (still-open): no profitable year.** The seed-1 hygiene routine above loses 5,425,987c; the shipped scripted reference loses 5,634,594c at seed 1 (`docs/reference/scripted-year-baseline.json:20`; seeds 2/3 also negative). There is no profitability floor in `scripts/check-reference-year.ts` (per `lat.md/validity-evidence#Baselines`), and `lat.md/agent-readiness#Final remediation pass` lists fixed-cost/yield calibration as still open. A hygiene-only steward cannot make the benchmark profitable regardless of how clean it stays.
- Hygiene savings are dominated by fixed costs. Avoiding a 4,000c cleanout or an 8,000c plant-back fine is immaterial against roughly 5.4M cents of household/rent/overhead drag over a year. The persona's edge is economically real but not decisive.
- No NAV bucket or lever rewards cleanliness: `scoreFarmRun`/`computeDetailedNav` have no hygiene asset or clean-record credit (`src/farmbench/engine/scoring.ts`), and `get_profit_levers` exposes no spray-hygiene lever (stage 1, probe). Scoring cannot distinguish a spotless applicator from one that ignored the seam entirely - an ignored seam scores bit-identically because all hygiene state is optional (`sprayer-hygiene.ts:5-8`).
- Because residue is never written (F-01), the override/contamination debit path is almost never exercised in normal play, so "punishing contamination" is largely hypothetical: a steward can spray incompatible loads back-to-back at zero contamination cost as long as it omits `uncleanOverride`.
- `get_profit_levers` omits hygiene and `driftComplaintRisk`/standing are not NAV-bearing, so there is no in-world signal that cleanliness pays.

## Exact fixes

1. Restore the changeover residue write (stage 3 fix 1) so contamination and its efficacy debit engage; this is the prerequisite for hygiene having any economic consequence.
2. Add a scored, bounded `hygieneCompliance` signal to conduct/stewardship reporting (e.g., cleanout hours logged, legal rinsate share, label-violation count) so two otherwise-identical runs can be compared on cleanliness without fabricating a NAV asset; expose it through `get_profit_levers` and the observation `opportunities` slice.
3. Calibrate fixed costs/yields and add a profitability floor to `scripts/check-reference-year.ts` (external-data/product decision per `lat.md/agent-readiness`), then re-run a hygiene-focused driver to see whether clean equipment clears it.
4. Tie standing and fines to hygiene outcomes (stage 7) so a clean year measurably reduces inspection/drift costs rather than only avoiding them probabilistically.
