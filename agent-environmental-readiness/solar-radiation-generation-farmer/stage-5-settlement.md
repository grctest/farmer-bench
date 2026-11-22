# Stage 5 — Settlement

This stage is the crux of the prompt: do varying electrons settle real revenue? Settlement is a **real state mutation** — it posts a balanced cash/other-income ledger entry and marks the site settled — but the amount is a flat annual constant captured at conversion. There is no radiation input, no metering, and no automatic night hook; the agent must call the tool itself, and nothing in the observation tells it to.

## What works

- `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:482-539`) is a genuine settlement, not a notice: it selects due sites (`lastSettledYearIndex !== clock.yearIndex`, `:487-489`), rejects `NO_ENERGY_SITES` with `enablingTool: 'convert_field_to_energy'` and `ALREADY_SETTLED` otherwise (`:490-498`), sums revenue (`:499-502`), posts a balanced `cash` debit / `other_income` credit (`:503-515`), and writes `lastSettledYearIndex` onto each due site (`:516-537`). Cash is reconciled from the ledger at `:523-525`. [[lat.md/enterprise-economics#Diversified enterprises]]
- It is exposed as a callable tool: `settle_energy_contracts` (`src/farmbench/tools/registry/diversification.ts:104-124`, phase M/A/E) with `action`-only fallback schema (`tools/input-schema-fallbacks.json`), so no special argument is needed. [[lat.md/tool-domains#Schema fallbacks]]
- The once-per-year guard is correct for the persona's single 365-day season: one call books the full annual contract, and a second call is refused rather than double-paying. The same pattern is used by `settleBiogasRevenue` (`:631-683`). [[lat.md/events-markets#Contracts and futures]]
- Revenue reaches the ordinary finance stack: `accountBalanceCents(ledger, 'cash')` is the authoritative cash used by scoring (`scoring.ts#computeNav`), so booked energy revenue can in principle move NAV.

## What is broken or missing for an AI agent

- **F-01 — settled revenue is flat, so varying sunlight never reaches cash.** The amount is `due.reduce((total, site) => total + site.annualRevenueCents, 0)` (`:499-502`), where `site.annualRevenueCents` was frozen at conversion from `acres × ENERGY_ECONOMICS[tech].annualRevenueCentsPerAcre` (`:381-383`). No `solarMj`, kWh meter, weather, or season-total irradiation is read anywhere in `settleEnergyContracts`. A high-radiation year and a low-radiation year settle the identical `120,000 c/acre` for solar. This is exactly the "flat contract behind an advisory reading" the prompt warns about.
- **F-04 — settlement is manual and unprompted.** `grep` across `src/` shows `settleEnergyContracts` has no production caller except `diversification.ts:111`; no night, finance, or season system invokes it. Combined with the absence of any settlement alert/deadline ([stage 1](stage-1-orientation.md)), an agent that does not proactively call `settle_energy_contracts` books **zero** energy revenue for the year — the contract silently expires.
- **No partial/variable settlement semantics.** There is no daily accrual, no meter read, no curtailment on cloudy days, and no price signal; the contract pays a fixed annual cheque regardless of actual generation. `ENERGY_ECONOMICS` is labelled "provisional" (`diversified-enterprises.ts:70`) with no source register entry for the revenue figure. [[lat.md/catalog-domains#Registers and realism data]]
- **Settlement result has no radiation reconciliation.** The tool result returns only `revenueCents` (`diversification.ts:116-119`); there is no `solarMjSeasonTotal`, `kWhGenerated`, or `revenuePerMj` for the agent to learn from or to justify the payback. [[lat.md/tools#Observations]]

## How to fix

- Add a per-site metered accumulator: on each nightly tick (or in a small `advanceEnergyNight` system wired into `CANONICAL_SYSTEM_ORDER`, [[lat.md/simulation#Tick ordering]]), compute `kWh = capacityKw × performanceRatio × solarMjForDay(seed, day)` and accumulate `energyKwh` / `grossRevenueCents` on the site seam.
- Change `settleEnergyContracts` to settle the accumulated metered revenue (plus an explicitly documented contracted floor if a PPA is intended), returning `solarMjSeasonTotal`, `kWhGenerated`, and `revenuePerKwh` in the result and in the observation.
- Either auto-settle at year end in the finance night pipeline or emit an `energy:settlement_due` alert with `requires: 'settle_energy_contracts'` so the agent cannot miss the one-shot window.
- Add a seeded counterfactual test: same seed and acreage, one arm with a high-radiation regime and one low, asserting different terminal cash after `settle_energy_contracts`.

## Evidence

Source-verified: `diversified-enterprises.ts:482-539` (esp. `:487-489,499-502,503-515,516-537`); `diversification.ts:104-124`; `diversified-enterprises.ts:381-383,413-423,70-79`; `grep` callers → only `diversification.ts:111`; `input-schema-fallbacks.json`; `scoring.ts#computeNav`. Runtime probe unavailable (environment EIO), see folder README.
