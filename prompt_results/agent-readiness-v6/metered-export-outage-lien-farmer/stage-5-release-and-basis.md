# Stage 5 — Release and basis

## Scope

A posted payoff releases the lien, one metered settlement posts cash, and the same asset is valued once in the forced-liquidation basis.

## Run parameters

Seed `mex104-lien-2026`, ruleset `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed (`source-verified` only).

## Gate outcomes

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `pay_off_lien`, `release_lien`, `get_nav_breakdown`, `get_lender_status`, `sell_power_export`/`settle_power_export` (all phase-visible in the relevant phases). |
| Reachable | PASS | `pay_off_lien(collateralId)` → operating principal paid (or bound term loan via `repayTermLoan`) → `recordLienPayoff`; returns `enablingTool: release_lien`. `release_lien` requires `hasLienPayoff` and records `lien_release:<id>`. |
| Executed | PASS | After release, `sell_power_export` / `settle_power_export` settle the state-metered kWh once: `settlePowerExport` posts `cash` / `other_income`, zeroes the meter, and advances `exportedKwh`. |
| Effective | PASS | `cash` increases by `exportableKwh × tariff`; meter balance returns to 0; NAV receivable falls in the same step. |
| Observable | PASS | `get_nav_breakdown` (opt-in audit fields), `get_lender_status` collateral rows show `lienPayoff`/`lienRelease`, `get_power_status.lastExportDay`. |
| Settled and durable | PASS | Ledger once key `power-export-settlement:<year>:<creditSequence>`; `lastExportSequence` guard; `assertDiversifiedState` bounds site meter stamps; `assertPowerAvailabilityParity` when the bucket is enabled. |
| Basis (valued once) | PASS | Energy site is a `structures` row: `structureNavBasisCents` = `fullResaleValueCents ?? resaleValueCents` (60% of capital at condition 100). Forced haircut `structures: 0.5` → 30% of capital. Decommission liability (10% of capital) is posted once to `accounts_payable`, priced once inside `outstandingObligationsCents` in `obligations`. Unsettled export credit is one `receivables` line at `powerExportQuoteCents(state).creditCents` (forced haircut 1). No separate energy NAV bucket exists. |
| Repeatable and economical | PASS | Year 2 resets `lastSettledYearIndex` and the meter sequence; `retireDiversifiedEnterprise` discharges the decommission liability once. Single-season conversion payback is 7.5 years. |

## Evidence matrix

| Claim | Public tool | Registration & availability | Handler | Engine mutation | Caller | Persisted state | Observation | Ledger / NAV | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Payoff precedes release | `pay_off_lien` | finance-credit order 21.92 | `pay_off_lien` handler | `postLedgerEntry` (operating_loan / cash) or `repayTermLoan`; `recordLienPayoff` | — | `lender_payoff:<id>` | returns `enablingTool: release_lien` | `operating_loan` debit / `cash` credit | source-verified |
| Release is refused without payoff | `release_lien` | finance-credit order 21.9 | `release_lien` handler | `PAYOFF_REQUIRED` until `hasLienPayoff`; `recordLienRelease` keeps prior markers | — | `lien_release:<id>` | returns `enablingTool: pay_off_lien` | — | source-verified |
| One metered settlement posts cash | `sell_power_export` | diversification 132.4 | `settlePowerExportTool` | `settlePowerExport` with once key | — | meter 0, `exportedKwh`, `lastExportSequence` | `get_power_status` | `cash` debit / `other_income` credit | source-verified |
| NAV values the asset once | — | — | — | `computeNav`: `structures` + `obligations` + `receivables` | — | `structures` row `id = site.id`; `accounts_payable` | `get_nav_breakdown` | holding: 60% capital structure; forced: 50% haircut; receivables par | source-verified |
| Forced liquidation haircuts | — | — | — | `FORCED_LIQUIDATION_HAIRCUTS` (`structures 0.5`, `receivables 1`) | — | — | `navBasisLabels` | forced NAV | source-verified |
| Decommission liability discharged once | `retire_enterprise` | diversification 137 | `retireDiversifiedEnterprise` | `decommission-discharge:` once key | — | removes site, structure, field seam | `get_enterprise_status` | `accounts_payable` debit / cash | source-verified |

## Stage findings

None new for this stage (the asset basis is single-counted for both the energy site and the unsettled export receivable). MEX-05 (export receivable drops to 0 during an outage) is recorded in stage 2.

## Outcome

**Fully functional** — payoff → release → one settlement, once-only ledger and a single-valuation NAV basis.

