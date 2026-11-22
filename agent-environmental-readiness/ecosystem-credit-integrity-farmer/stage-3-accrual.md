# Stage 3 — Accrual

Accrual math is genuine: published rates, acres, contract years and measurement uncertainty produce a number, and `settle_ecosystem_credits` turns that number into cash. The problem is *what the number means*: a five-year contract is issued and paid in year 1, uncertainty is caller-supplied, and one configured rate has no program at all.

## What works

- `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`src/farmbench/engine/ecosystem-markets.ts:8-15`) publishes carbon 0.35 tCO2e/acre-year, water_quality 12 lb-N-reduced/acre-year, biodiversity 1 habitat-acre-year/acre-year. `ecosystemCreditUnits` (`:78-98`) computes `acres × years × rate × (1 − uncertainty%)`, rejects non-positive years and out-of-range uncertainty, and rounds to 0.001 units. [[lat.md/marketing-channels#Ecosystem markets]]
- `ecosystemCreditPaymentCents` (`:302-310`) prices credits at the program's `credit_price_cents` (1,800¢/tCO2e for `eco-carbon-cover`, 900¢ for water, 2,200¢ for biodiversity in `src/farmbench/catalog/data/ecosystem-markets/programs.json`) and rejects negative/non-finite input.
- `settle_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:1416-1494`) has live callers in the registry (`:1728`), checks `status === 'verified'` (`:1433`), guards double settlement with `note === 'credits settled'` (`:1436-1438`), and posts `cash` debit / `other_income` credit (`:1457-1473`). It mutates `finance.cashCents` from the ledger (`:1476-1492`).
- Property-level bands are calibrated enough to be guarded: `ecosystem-carbon-credit-price` (500–3000¢/tCO2e) and `ecosystem-average-registry-fee` (100–700¢/acre) with 50% tolerance and `confidence: 'low'` in `src/farmbench/validity/calibration-bands-late.ts:60-82`; the domain is in `B2_CALIBRATION_DOMAINS` (`src/farmbench/validity/calibration.ts:216-230`). [[lat.md/validity#Calibration and performance]]

## What is broken or missing for an AI agent

- **Five years of credits are paid in year 1.** `verifyEcosystemCredits` sets `years = Math.max(1, input.program.contract_years)` (`ecosystem-markets.ts:165`) and `ecosystemCreditUnits` multiplies by that whole term (`:95`). For 40 acres of `eco-carbon-cover`: 40 × 0.35 × 5 = **70 tCO2e** and 70 × 1,800¢ = **126,000¢ ($1,260)** paid immediately, versus 25,200¢ for one year. `programs.json` declares `verification: third_party` and `contract_years: 5`, but there is no annual measurement event.
- **Uncertainty is caller-controlled.** `measurementUncertaintyPct` is accepted from the verify tool (`advanced-systems.ts:1387-1395`) and defaults to 0 when omitted (`ecosystem-markets.ts:161-164`). An agent can omit it to avoid the haircut entirely; nothing derives it from `measurement: soil_test` / `remote_sensing` or from a verifier record.
- **The one-year alternative is dead code.** `verifyEcosystemCreditsForYear` (`ecosystem-markets.ts:186-210`) issues exactly one year's credits (`:203-208`), requires evidence (`:189-191`) and rejects a second verification in the same `yearIndex` (`:192-194`). A definitive repo scan finds no caller; `advanced-systems.ts:1364` calls the legacy `verifyEcosystemCredits` instead. [[lat.md/validity#Calibration and performance]]
- **A dead rate.** `nitrogen: 8` in `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`ecosystem-markets.ts:14`) has no program of `kind: nitrogen` in `programs.json`; it can never be reached through the public catalog.
- **No observable accrual ladder.** `get_ecosystem_markets` (`advanced-systems.ts:182-203`) shows `creditsIssued` only after verification; there is no per-year accrual field, no "earned to date" vs "issued" distinction, and no notice when a credit year elapses.
- **No seeded measurement.** `ecosystem.markets` exists as an RNG stream (`src/farmbench/core/rng.ts:36`) but no production caller draws from it; issuance is a pure function of caller inputs.

## How to fix

- Wire `verifyEcosystemCreditsForYear` into `verifyEcosystemTool` (`advanced-systems.ts:1364`) and change `settle_ecosystem_credits` to settle only `lastVerificationYearIndex` credits; keep `ecosystemCreditUnits(..., 1, ...)` as the single live curve and delete or deprecate the multi-year default at `ecosystem-markets.ts:165`.
- Derive `measurementUncertaintyPct` from program `measurement` / a seeded verifier outcome on the `ecosystem.markets` stream instead of accepting it from the caller; add `creditsEarnedYearIndex` and `creditsSettledYearIndex` to the record and project them into `get_ecosystem_markets`.
- Remove `nitrogen` from the rate table or add a catalog program that uses it; add a seeded one-year-vs-five-year counterfactual test that the year-1 cash payout uses one year of credits.

## Evidence

Source-verified: `ecosystem-markets.ts:8-15,78-98,161-174,186-210,302-310`; `advanced-systems.ts:1364-1396,1416-1494,1728`; `catalog/data/ecosystem-markets/programs.json`; `calibration-bands-late.ts:60-82`; `calibration.ts:216-230`; `core/rng.ts:36`. Runtime probe unavailable (environment EIO); see folder README.
