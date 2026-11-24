# Liquidity-manager farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: cash-flow guardianship — read the payable wall, project cash, draw/repay the operating line, service term credit and keep covenants without tripping bankruptcy. Production depth, marketing strategy and land expansion are out of scope except where a cash decision changes them; home life and succession excluded. In scope: all seven stages in prompt §3.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md` (focus: `lat.md/finance`, `lat.md/finance-night`, `lat.md/enterprise-economics`, `lat.md/land-water#Leases`, `lat.md/scoring`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/tools`, `lat.md/simulation`, `lat.md/agent-readiness`).
- Consulted v1/v2 (none for this scenario), the v3 folder (`agent-readiness-v3/liquidity-manager-farmer/README.md`, `findings-and-fixes.md` + stage docs), `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation).
- Re-derived every v3 finding (LM-1…LM-12) against current source by opening cited `src/...` files. Baseline read directly. **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed)**; probe-derived numbers are historical.

## Fresh bottom line

This scenario was heavily remediated after v3: **LM-1/2/3/4/6/7 are FIXED; LM-5 is still partial**. `file_lender_package` uses the engine's `LENDER_PACKAGE_DOCUMENTS` (`finance-credit.ts:353`); `get_lender_status` is state-derived with caller overrides behind `whatIf` (`finance.ts:983-1104`); `request_credit` uses `creditRatingFromApplications`/`DEFAULT_PRIME_PCT` and reports `ignoredArgs` (`finance-credit.ts:134-259`); pledged collateral now raises the draw cap (`finance.ts:237-245`); published profit flags are verified bidirectionally but seed 1 is unprofitable (`docs/reference/scripted-year-baseline.json:18-43`); the commercial-denial screen uses real NAV/debt/DSCR (`finance-credit.ts:175-186`); and the covenant step-up feeds the Night line rate (`lending-night.ts:58-69`). Still open: LM-8 (payables-only projection), LM-9 (no balance-sheet report tool), LM-10 (alert lacks structured enabling tool), LM-11 (no treasury levers) and LM-12 (`get_credit_status` still ignores state). No new regressions found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LM-1 | Critical | FIXED | Lender-package doc vocabulary now matches the engine's required set. |
| LM-2 | High | FIXED | `get_lender_status` derives from farm state; overrides behind `whatIf`. |
| LM-3 | High | FIXED | `request_credit` ignores caller rating/prime; state-derived rate/lag. |
| LM-4 | High | FIXED | Collateral headroom now raises the operating-line draw cap. |
| LM-5 | High (design) | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no treasury band. |
| LM-6 | Medium | FIXED | Commercial-denial screen uses real NAV/debt/DSCR and records a denial. |
| LM-7 | Medium | FIXED | Covenant rate step-up feeds Night interest; line rate from prime+rating+step-up. |
| LM-8 | Medium | still-open | `project_cash_flow` remains payables-only with a historical cash-flow leg. |
| LM-9 | Medium | still-open | No `report` selector for balance-sheet/cash-flow reports. |
| LM-10 | Low | still-open | Payable-wall alert still lacks a structured enabling action. |
| LM-11 | Low | still-open | No treasury levers in `get_profit_levers`/opportunity slice. |
| LM-12 | Low | still-open | `get_credit_status` still ignores farm state. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Obligations/NAV/profit-lever reads, lender/credit status |
| [stage-2-projection.md](stage-2-projection.md) | `project_cash_flow`, statements, dry-run |
| [stage-3-borrowing.md](stage-3-borrowing.md) | Operating line, emergency micro, term credit, rating/prime |
| [stage-4-servicing.md](stage-4-servicing.md) | Interest accrual, term service, overdraft, repayment |
| [stage-5-covenants.md](stage-5-covenants.md) | Covenants, collateral/liens, borrowing base, rollover |
| [stage-6-alerts.md](stage-6-alerts.md) | Payable-wall alerts, enabling tools, deadlines |
| [stage-7-solvency.md](stage-7-solvency.md) | Seed-1 NAV, bankruptcy gate, profitability verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, closed v3 items |

## Severity legend

- **Critical** — makes a headline treasury action unusable when it matters.
- **High** — blocks or materially misleads a competent agent trying to stay solvent; also used for design gaps.
- **Medium** — survivable but uncalibrated or not state-derived.
- **Low** — deterministic detail that costs rounds or violates stated design.
- **FIXED / still-open** — v3 status re-derived against current source.
