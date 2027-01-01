# Lender-covenant and collateral farmer — agentic readiness audit

## Overall verdict

**Implemented and verified.**

- **Technical support:** all twelve findings from the original source audit (LCF-01 through LCF-12) are remediated and covered by targeted tests. The lender loop is exposed and wired through `TOOL_REGISTRY`; the Night finance pass evaluates covenant and interest paths; pledged lots are guarded at the principal sale outlets. The remediation fixes the year-zero complete package and day-275 rollover (LCF-01), term-loan-only covenant exposure (LCF-02), persisted-line-limit servicing (LCF-03), D-rating status parity (LCF-04), returned-payment provenance (LCF-05), filing-day preservation (LCF-06), pending disbursement and pending-pledge visibility (LCF-07), state-derived underwriting inputs (LCF-08), overdraft-distress timing (LCF-09), livestock collateral resolution (LCF-10), the live collateral-sale covenant marker (LCF-11), and the effective draw ceiling readout (LCF-12).
- **Economic viability:** **not established by a fixed-seed full-season run** in this remediation (no operator-authorized fixed-seed dispatcher probe was executed). The year-zero package and day-275 rollover obstruction documented in the audit is removed, so the seasonal lender edge is no longer structurally unreachable in a 365-day season. Targeted unit and handler-level tests verify the recorded technical behavior.

## Post-remediation findings status

| ID | Severity | Finding | Current status |
| --- | --- | --- | --- |
| LCF-01 | High | Year-zero complete lender package and day-275 rollover were unreachable | Implemented and verified |
| LCF-02 | High | Covenant Night skipped term-loan-only borrowers | Implemented and verified |
| LCF-03 | High | `serviceDueTermLoans` could draw beyond the persisted package limit | Implemented and verified |
| LCF-04 | High | `get_credit_status` rewrote a recorded D rating to C | Implemented and verified |
| LCF-05 | High | `record_returned_payment` could manufacture a commercial denial | Implemented and verified |
| LCF-06 | Medium | Re-filing outside the review window could overwrite a timely filing day and degrade terms | Implemented and verified |
| LCF-07 | Medium | Pending credit disbursements were not enumerated and the pledge view read a dead key | Implemented and verified |
| LCF-08 | Medium | Commercial underwriting used inaccurate working-capital and DSCR proxies | Implemented and verified |
| LCF-09 | Medium | Overdraft distress fired one night late and counted only deep overdrafts | Implemented and verified |
| LCF-10 | Low | `pledge_collateral` advertised livestock but could not resolve a herd | Implemented and verified |
| LCF-11 | Low | `no_collateral_sale_without_consent` had no writer | Implemented and verified |
| LCF-12 | Low | `get_lender_status` omitted effective pledged headroom from the draw-capacity readout | Implemented and verified |

All findings above remain detailed in [findings-and-fixes.md](findings-and-fixes.md), which now includes an Implementation status section.

## Audit basis

- **Original audit repository revision:** `412ab859d` (source-only inspection on 2026-12-29).
- **Remediation:** implemented and verified 2026-12-31; see [findings-and-fixes.md](findings-and-fixes.md) Implementation status and [verification.md](verification.md).
- **Reference configuration for the planned season:** seed `1` (the runner's fixed fallback), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks.
- **Runtime evidence in the original audit:** none (source-only). The remediation adds targeted `bun test` evidence as recorded in [verification.md](verification.md).
- **Evidence classes:** **source-verified** (current source and design contract), **committed-artifact** (not used for current-status claims), **runtime-probed** (targeted unit/handler tests in the remediation record), and **historical** (prior findings or notes only).

## Pre-remediation findings snapshot (original audit evidence, preserved)

The table below records the findings as written by the source-only audit on 2026-12-29. All are now implemented and verified; see the post-remediation table above and [findings-and-fixes.md](findings-and-fixes.md).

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
