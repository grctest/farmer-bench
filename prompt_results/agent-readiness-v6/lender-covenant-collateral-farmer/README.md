# Lender-covenant and collateral farmer — agentic readiness audit

## Overall verdict

**Partially functional.**

- **Technical support:** the lender loop is largely exposed and wired: the credit, package, collateral, lien-release, guarantee, distress, ledger, and NAV tools exist through `TOOL_REGISTRY`; the Night finance pass calls the covenant and interest paths; and pledged lots are guarded at the principal sale outlets. However, several core lender paths have source-verified defects, including an unreachable year-zero complete package and operating-line rollover, omitted covenant checks for term-loan-only borrowers, and an automatic term-loan servicing draw that ignores the persisted lender line limit.
- **Economic viability:** **not established by this audit.** No fixed-seed public-dispatcher run was authorized, so this source-only audit makes no runtime profitability claim. The source arithmetic already shows that the first-year rollover path is structurally unreachable in a canonical 365-day season: the required prior-year tax return cannot exist at `yearIndex === 0`. That is a material constraint on the persona's seasonal edge regardless of seed.

## Audit basis

- **Repository revision:** `412ab859d` (source-only inspection).
- **Date:** 2026-12-29.
- **Reference configuration for the planned season:** seed `1` (the runner's fixed fallback), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks.
- **Runtime evidence:** none. No `bun test`, no full check chain, no live provider, and no fixed-seed dispatcher probe were run. All material findings below are **source-verified** unless marked otherwise.
- **Evidence classes:** **source-verified** (current source and design contract), **committed-artifact** (not used for current-status claims), **runtime-probed** (none), and **historical** (prior findings or notes only).

## Findings at a glance

| ID | Severity | Finding | Stage |
| --- | --- | --- | --- |
| LCF-01 | High | Year-zero complete lender package and day-275 rollover are unreachable because `prior_year_tax_return` is impossible at `yearIndex === 0` | 04 |
| LCF-02 | High | Covenant Night skips term-loan-only borrowers because `hasLenderExposure` checks only operating-line debt or filed docs | 02 |
| LCF-03 | High | `serviceDueTermLoans` can auto-draw the operating line beyond the persisted package limit | 07 |
| LCF-04 | High | `get_credit_status` rewrites a recorded D rating to C, so its decision can disagree with `request_credit`'s hard D refusal | 01, 07 |
| LCF-05 | High | `record_returned_payment` can be self-triggered to manufacture a rating downgrade and commercial denial that unlocks `government_direct` | 06 |
| LCF-06 | Medium | Re-filing a package outside the review window overwrites `lender_filed_day` and re-prices an otherwise complete package as incomplete | 04 |
| LCF-07 | Medium | Pending credit disbursements are not published by the status reads; `creditPledgeView` derives `pledgedIds` from a funds key that has no writer | 01, 07 |
| LCF-08 | Medium | The commercial underwriting screen uses cash/debt and cash/NAV as working-capital and DSCR proxies and ignores term loans, payables, and taxes | 06, 07 |
| LCF-09 | Medium | Overdraft distress fires one night late and never counts an overdraft smaller than $2,000 | 06 |
| LCF-10 | Low | `pledge_collateral` advertises livestock collateral, but `resolveCollateralValueCents` cannot resolve a herd | 03 |
| LCF-11 | Low | The `no_collateral_sale_without_consent` marker has no writer, so that covenant is inert | 02 |
| LCF-12 | Low | `get_lender_status` omits the active pledged-collateral headroom from the published borrowing base, understating draw capacity after a pledge | 03 |

## Files

- [01-orientation.md](01-orientation.md) — status reads, NAV/covenant inputs, borrowing base, package gaps, pending disbursements, and what-if isolation.
- [02-covenant-tests.md](02-covenant-tests.md) — preview versus Night evaluation, thresholds, remedies, cure/default timing, and repeat-night behavior.
- [03-collateral.md](03-collateral.md) — pledges, releases, warehouse receipts, advance rates, and all-outlet lien guards.
- [04-review-windows.md](04-review-windows.md) — filing, evidence, window boundaries, line limit, rollover, and freeze recovery.
- [05-guarantees.md](05-guarantees.md) — quote calculator versus live government-guaranteed credit.
- [06-distress-interaction.md](06-distress-interaction.md) — emergency micro-credit, returned payments, supplier holds, denials, and overdraft distress.
- [07-credit-access.md](07-credit-access.md) — product applications, scheduled disbursements, term loans, operating line, interest, fees, and NAV reconciliation.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact source fixes and positive/negative regressions.
- [verification.md](verification.md) — method, source trace, prior-finding cross-check, and technical/economic result split.

`prior/` and `probes/`, if present, were not modified.

## Current implementation note cross-check

- **LEND-01 (unconsented operating-line draw leaves a permanent `new_debt_without_consent` marker):** **does not reproduce** on the current source. The marker is written only when an explicit `consent: true` request is refused (`src/farmbench/tools/registry/finance.ts#borrow_operating_line`), and the marker is year-scoped and cleared by a clean covenant night (`src/farmbench/engine/lender.ts#checkLenderCovenants`). This is a **source-verified** current-status correction to the historical note.
- **M-43-1 (livestock and insured-crop collateral absent):** **does not reproduce**; `src/farmbench/engine/lender.ts#eligibleCollateralFromState` derives both from state.
- **M-43-3 (guarantee fee preview) and L-43-4 (duplicate package-status path):** the current source has a single package-status path in `file_lender_package` and a `get_lender_status` guarantee quote path. They remain covered by the guarantee and review-window stages.
