# Liquidity-manager farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: the payable wall, NAV detail, financial report, credit status, lender status and profit levers are provider-visible `*` reads; `borrow_operating_line`, `repay_operating_line`, `request_credit`, `request_emergency_micro`, `refinance_loan`, `file_lender_package`, `pledge_collateral`, `release_lien` and `record_credit_denial` are registered M/A/E mutations that reach real ledger/debt state. `request_credit` ignores caller `rating`, `primePct` and filing flags and caps requests by published product caps, and `settlementSweepsNight`/`interestAccrualNight`/`covenantsNight` are live Night callers. Three caller-trusted trust-boundary defects defeat underwriting: a self-attested collateral value inflates the borrowing base, a self-service lien release bypasses the sale guard, and a self-attested commercial denial unlocks cheap government-direct credit. Technical support is therefore partial despite broad wiring.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed, so disciplined-borrowing solvency and profitability are unmeasured. The published reference is a committed artifact for the scripted driver (seed 3 profitable, seeds 1-2 unprofitable) and does not establish this persona's economics.

## Scope

The cash-flow-guardian persona: payable-wall reads, cash-flow projection, operating-line and term borrowing, servicing, covenants and collateral, traced over a 365-day `standard` horizon. Production depth, marketing and land expansion are out of scope except where a cash decision changes them. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design/implementation-map docs plus README/CHANGELOG read; traced registry assembly, provider schema export, state availability, dispatcher validation/normalization/idempotency, handlers, engine mutation, Night finance order, observation, ledger/NAV and invariants. Searched callers of every named debt, credit, lender and report helper. Prior audit reports were not used as authority. Labels: **source-verified**, **committed-artifact**, **historical**; nothing is **runtime-probed**.

## Severity counts

Critical 1; High 2; Medium 3; Low 0. A concurrent A1-A16 remediation wave may have closed any mapped item; re-check live source before claiming it remains open.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Projection | [stage-2-projection.md](stage-2-projection.md) | Partially functional |
| 3 | Borrowing | [stage-3-borrowing.md](stage-3-borrowing.md) | Partially functional |
| 4 | Servicing | [stage-4-servicing.md](stage-4-servicing.md) | Partially functional |
| 5 | Covenants | [stage-5-covenants.md](stage-5-covenants.md) | Not functional for trust boundary |
| 6 | Alerts | [stage-6-alerts.md](stage-6-alerts.md) | Partially functional |
| 7 | Solvency | [stage-7-solvency.md](stage-7-solvency.md) | Not verifiable |

## Top open issues


- **C-34-1 (Critical):** `pledge_collateral` accepts caller-supplied `collateralValueCents` with no asset check, inflating `pledgedCollateralHeadroomCents` and therefore `borrowOperatingLine` capacity — a cash mint.
- **H-34-2 (High):** `release_lien` records lender consent on demand with no lender/review gate, letting a caller free pledged collateral from `lienSaleGuard`.
- **H-34-3 (High):** `record_credit_denial` self-attests the commercial denial marker that gates `government_direct` underwriting.
- **M-34-4 (Medium):** `repay_operating_line` posts cash without a cash-on-hand gate and can drive cash negative.
- **M-34-5 (Medium):** no public tool exposes the forced-liquidation NAV basis; `get_nav_breakdown` returns the holding mark only.
- **M-34-6 (Medium):** `request_credit` accepts caller-supplied `newStorage`/`promotionalRateOffered` prerequisites.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
