# Stage 7 — Profit

## Intended behavior

`lat.md/scoring#NAV and outcomes` says `scoreFarmRun` scores opening against terminal on the policy-selected basis and always carries both bases; `lat.md/validity-evidence#Baselines` records the fixed-seed 365-day reference as reproducibility evidence, not a profitability guarantee. The persona's question: does a fixed-seed year reward matched varieties and punish mismatches, or is selection cosmetic?

## What works now

- Selection is **not cosmetic at the margin**. Four full 365-day `scoreFarmRun` comparisons on seed 1 (same opening, one planting on F-001 at the full 33,500 seeds/ac rate, otherwise no management) returned:
  - `corn-95rm` (best cold-tolerant/early match): **−5,793,255c**, stand `stage: 'mature'`, settled `yieldPotentialPerAcre 83.72`.
  - `corn-105rm`: **−5,824,161c**, `yieldPotentialPerAcre 76.88`.
  - `corn-115rm` (worst cold-sensitive mismatch): **−5,878,352c**, `yieldPotentialPerAcre 0`.
  - no planting control: **−5,407,987c**.
- The best-vs-worst spread is **85,097c** (≈$851), and the ordering is exactly what `rankVarieties` predicts for a cold seedbed (early/cold-tolerant beats full-season). Relative yield and relative NAV both reward the match.
- The published reference agrees in sign: `docs/reference/scripted-year-baseline.json` seed 1 is **−5,634,594c** (opening 26,586,000c → terminal 20,951,406c), with seeds 2 and 3 also negative. `src/farmbench/engine/scoring.ts#scoreFarmRun` and `src/farmbench/engine/scoring.ts#bankruptcyReason` are the shared authoritative reads.

## What is broken / missing now

1. **V-12 (Critical, still-open): no variety makes the year profitable, and the strategy is worse than idling.** The best matched planting lost **385,268c more** than the no-plant control (−5,793,255 vs −5,407,987); the worst lost 470,365c more. Seed cost, harvest cost (92c/bu), fuel/wear and fixed household/rent costs swamp the ~3,350 bu × 460c gross. `lat.md/agent-readiness#Final remediation pass` and `lat.md/validity-evidence#Baselines` both state that fixed-cost/yield calibration needs external economic data and no profitability floor is enforced (`scripts/check-reference-year.ts` verifies the baseline but does not enforce profit). This is a calibration/product decision, not a local wiring fix.
2. **V-05 (High, carried): the catalog SKUs the agent can buy are the ones that can zero yield on seed 1**, so a naive "buy the premium SKU" agent is punished for a reason unrelated to its fit decision. No amount of correct ranking fixes this without the settlement fix.
3. **V-03 (High, carried): no agent-visible GDD/frost inputs means the observed ~$851 match premium is not reliably achievable** by a tool-only agent — the probe had to supply `remainingGdd` and `frostRisk` by hand.
4. Score granularity: the persona's "market destination" fit is not scored. `scoreFarmRun` reads NAV; there is no variety×destination term, and `get_market_offers` is not joined to any variety quality profile (stage 2).

## Exact fixes

- Source external fixed-cost/yield calibration (household draw, rent, seed and harvest cost bands) and add a profitability floor to `scripts/check-reference-year.ts`; this is the owner of V-12 and is explicitly deferred pending economic data in `lat.md/agent-readiness#Final remediation pass`. Do not patch constants arbitrarily.
- Close V-05 and V-03 first so the ~$851 relative edge is reachable and the purchasable SKUs behave as ranked; then re-measure the matched vs no-plant delta — the current −$3,853 penalty may shrink once catalog early SKUs settle a stand.
- Add a scored `varietyChoice` provenance field to `src/farmbench/runner/results.ts#createRunResultRecord` so a benchmark can distinguish a matched from a mismatched planting at the same seed without re-deriving `effectData` from archives.
- Join variety grade profiles to `get_market_offers` prices in the ranking tool so destination fit reaches NAV through a priced, auditable path.
