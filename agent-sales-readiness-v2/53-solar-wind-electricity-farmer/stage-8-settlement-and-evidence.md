# Stage 8 — Settlement and evidence

There is no committed fixed-seed artifact for energy conversion or settlement, and the single probe attempt was blocked by EIO. The mechanics are source- and unit-test-verified, but the persona's cash/kWh/NAV flow is not demonstrated by any committed scenario.

## What works

- `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts:1230-1282`) can evidence the flow through real dispatcher calls, cash-debit measurement, ledger balancing and `scoreFarmRun`. The committed baseline verifies 12 mechanic scenarios with hashes and `ledgerBalanced` flags. [[lat.md/validity-evidence#Baselines]]
- Unit tests cover conversion, once-per-year settlement and condition derating (`tests/unit/engine/diversified-enterprises.test.ts`, `p0-energy-ecosystem-integrity.test.ts`, `p1-enterprise-arbitration.test.ts`, `w8-environmental-readiness.test.ts`).
- The `energy_biogas_ecosystem_credits` mechanic scenario does commit biogas settlement and ecosystem credits (`src/farmbench/runner/scripted.ts:1177-1197`; baseline profit +204,150, value flow 1,003,150), proving the diversified tool group is reachable through the dispatcher — just not the energy half.

## What is broken or missing for an AI agent

- **F-02:** no `convert_field_to_energy`/`settle_energy_contracts` call exists in `src/farmbench/runner/**`; the baseline stores no energy fields. The top-level seed-1 reference (−470,673 cents) is crop-driven.
- **F-01:** even if a driver were added today, metered revenue would be seed-independent until `runConfig.weatherSeed` is written.
- **F-09:** fixed-seed probe attempts failed with EIO on `bun`/`cli.ts`; no result was fabricated.

## How to fix

1. Thread the run seed (F-01), then add an `energy_year` driver with staged conversion, day-365 settlement and a power-export step.
2. Extend the baseline JSON and `scripts/check-reference-year.ts` with capital, kWh, condition, revenue, export credit and NAV deltas.
3. Re-run fixed-seed probes on stable storage and publish a payback counterfactual.

## Evidence

`src/farmbench/runner/scripted.ts:45-58,1177-1197,1230-1282`; `docs/reference/scripted-year-baseline.json`; `tests/unit/engine/diversified-enterprises.test.ts`; [[lat.md/validity#Publication gates]], [[lat.md/validity-evidence#Baselines]]. Probe unavailable (EIO), see F-09.
