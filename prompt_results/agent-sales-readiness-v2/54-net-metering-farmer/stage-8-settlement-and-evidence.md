# Stage 8 — Settlement and evidence

No committed fixed-seed artifact settles a power export, and the single probe attempt was blocked by EIO. The export setter is source- and unit-test-verified, but there is no runtime proof that a power credit lands in cash, receivables, NAV or standing over a season.

## What works

- `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts:1230-1282`) can evidence the flow through real dispatcher calls, cash-debit measurement, ledger balancing and `scoreFarmRun`; the committed baseline verifies 12 mechanic scenarios with hashes and `ledgerBalanced` flags. [[lat.md/validity-evidence#Baselines]]
- The baseline's `energy_biogas_ecosystem_credits` scenario proves that diversified tools (digester build and biogas settlement) are reachable and settle real cash (profit +204,150, value flow 1,003,150) — the same registry group that hosts the power-export tools.
- Unit tests cover the power seam (`tests/unit/w3-power.test.ts`, `tests/unit/engine/w8-environmental-readiness.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`).

## What is broken or missing for an AI agent

- **F-04:** `SALES_MECHANIC_SCENARIOS` (`src/farmbench/runner/scripted.ts:45-58`) has no power-export entry, and no `src/farmbench/runner/**` file calls `sell_power_export`/`settle_power_export`. The baseline stores no export meter, tariff, credit or receivable fields.
- **F-01:** even if a scenario were added, the meter cannot be filled without first converting a field to energy (F-01/F-09), so a power-only persona cannot be demonstrated.
- **F-10:** probe attempts failed with EIO on `bun`/`cli.ts`; no runtime result was fabricated. Top-level seed-1 reference is unprofitable (−470,673 cents in the JSON), and docs quote stale numbers.

## How to fix

1. Add a `power_export` mechanic scenario that seeds/generates export kWh and calls the export tool; publish meter, tariff, credit, cash and NAV deltas in the baseline and reference checker.
2. Decouple the meter from energy sites (F-01) and thread the run seed (F-09) so the scenario is reproducible and seed-sensitive.
3. Re-run fixed-seed probes on stable storage and reconcile doc profit prose with the committed JSON.

## Evidence

`src/farmbench/runner/scripted.ts:45-58,1177-1197,1230-1282`; `docs/reference/scripted-year-baseline.json`; `tests/unit/w3-power.test.ts`; [[lat.md/validity#Publication gates]], [[lat.md/validity-evidence#Baselines]]. Probe unavailable (EIO), see F-10.
