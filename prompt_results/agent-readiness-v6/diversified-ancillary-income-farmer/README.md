# Diversified / ancillary-income farmer — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Diversified enterprises settle and the power-export alias is verified; retirement liabilities and digestate income timing remain open. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (`265dcc16`, re-run `b22a8a34`) retained only as **historical** leads. Every claimed gap was re-verified by direct reads; no open gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Agritourism, energy conversion/settlement, digester and ancillary/custom-work paths reach real handlers with caps and idempotency. Two verified defects: **F18-01 (Medium)** `retire_enterprise target=energy` clears `energySites`, so the state-derived decommission liability readout becomes zero while the ledger payable may remain; **F18-02 (Medium)** `settleBiogasRevenue` credits `other_income` for digestate book value at settlement without a matching production-cost debit.
- **Economic viability:** **Not verifiable from source alone.** No fixed-seed 365-day diversification margin was measured.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; opening scenario: default/base opening; horizon: 365 days (1460 ticks).
- Evidence labels: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider.

## Scope

Non-traditional revenue only — agritourism, field-to-energy, biogas/digestate, ancillary/custom work, monetization/exit/NAV. No deep crop/animal production except gates (herd size for digester, fields for energy).

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Agritourism | Fully functional by source | [stage-2-agritourism.md](stage-2-agritourism.md) |
| 3 | Field-to-energy | Fully functional by source | [stage-3-field-to-energy.md](stage-3-field-to-energy.md) |
| 4 | Biogas | Partially functional | [stage-4-biogas.md](stage-4-biogas.md) |
| 5 | Ancillary/custom work | Fully functional by source | [stage-5-ancillary-custom-work.md](stage-5-ancillary-custom-work.md) |
| 6 | Monetization, exit and NAV | Partially functional | [stage-6-monetization-exit-and-nav.md](stage-6-monetization-exit-and-nav.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. **F18-01 (Medium)** — `retire_enterprise target=energy` (`diversification.ts:675-747`) clears `energySites`; `diversifiedDecommissionLiabilityCents(state)` then returns zero while `accounts_payable` may retain the unpaid balance. **source-verified.**
2. **F18-02 (Medium)** — `settleBiogasRevenue` (`diversified-enterprises.ts:1035-1051`) debits `inventory` and credits `other_income` for digestate value at settlement with no matching cost-of-production debit. **source-verified.**

## Now-fixed / re-verified items

- No previously-open diversified finding was resolved by commits after the prior audit; both F18-01 and F18-02 still reproduce. **source-verified.**
- Power-export canonical alias behavior (`settle_power_export` alias of `sell_power_export`) re-verified; no duplicate settlement risk. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 2 open findings — F18-01/F18-02 Medium. No full closure; `DIGESTATE_HANDLING_COST_CENTS_PER_KG` now posts a matching cost (partial improvement), power-export alias re-verified as a non-finding.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
