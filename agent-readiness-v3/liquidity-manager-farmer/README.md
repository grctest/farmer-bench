# Agent readiness review v3 — the liquidity-manager farmer

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: cash-flow guardianship (read the payable wall, project cash, draw and repay the operating line, service term credit, keep covenants, stay liquid without tripping bankruptcy). This is a genuine re-derivation from current source and seed-1 probes, not a copy of a prior audit. No `agent-readiness/` or `agent-readiness-v2/` folder exists for this scenario; cross-persona v2/v3 findings were read only as background context.

## Scope

- **In scope:** the four-phase/365-day clock; `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers`, `project_cash_flow`, statement reports; operating-line draw/repay, term products, emergency micro-credit, credit decisions and rating/prime effects; nightly interest accrual, term service, overdraft distress; covenants, collateral/liens, borrowing base, review windows, rollover; high-severity finance alerts; NAV/bankruptcy settlement over a fixed-seed year.
- **Out of scope (prompt section 5):** household life and post-death succession; production depth, marketing strategy, and land expansion except where a cash decision directly changes them. The lens is whether treasury management is live and sufficient for solvency.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`). Focus: `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/land-water.md#Leases`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/simulation.md`, `lat.md/agent-readiness.md`.
2. Adopted the persona with fixed seed `1`, no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool` (`/workspace/.tools/bun`, workdir `/workspace/farmer-bench`), with `assertStateInvariants`, `assertLedgerBalanced`, `accountBalanceCents` and `computeNav` checkpoints. State is read from `session.run.state`, not the immutable `createRun` return object.
3. Traced every section-3 stage for exposure, reachability and real state mutation/settlement; verified each named section-4 source file and symbol against current code (no v1/v2 line numbers trusted).

Probe files (outside the repository): `/tmp/opencode/probe-liquidity-discover.ts`, `probe-liq-{a,b,c,d,e,f,g,year}.ts`. Two probes inject synthetic data into an in-memory state only (never engine code): `probe-liq-c.ts` calls `checkLenderCovenants`/`rolloverOperatingLine` with a synthetic `clock.day` of 306/275, and `probe-liq-e.ts` builds an observation from a state with `cashCents` lowered and a large synthetic obligation to force the finance alert. All other numbers come from unmodified seed-1 dispatcher runs.

## Bottom line (FRESH)

**The core money plumbing works: operating-line draws/repayments, emergency micro draws, term credit applications and disbursements, interest accrual, term service, liens, and the automated payable-wall alert all mutate real state, post balanced ledger entries, and tick cleanly on seed 1.** Dry-run previews are wired and do not touch farm state. A full 365-day no-op dispatcher year stays solvent (`bankruptcyReason === null`, no negative-cash or insolvency days, ledger balanced) but loses about $5.4M of NAV, matching the published reference (`docs/reference/scripted-year-baseline.json`, seed 1 `profitCents: -5634594`).

**What breaks the treasury strategy is the lender/observability layer, not the ledger.** Four defects block a disciplined agent: (1) `file_lender_package` accepts a different document vocabulary than the engine, so a filed package can never be complete and the operating line freezes at the day-275 rollover; (2) `get_lender_status` computes its entire readout from caller arguments rather than farm state, so the agent sees zeros and "missing documents" even after filing; (3) `request_credit` trusts caller-supplied `rating` and `primePct`, so rating events and prime do not constrain applications; (4) pledging collateral reports borrowing headroom but never raises the actual line, only encumbers sales. The calibrated commercial-denial triggers are advisory-only, and the covenant rate step-up is a dead seam. Profitability remains an external-data problem: cash earns nothing, so liquidity management is purely defensive.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LM-1 | Critical | NEW | `file_lender_package` doc vocabulary ≠ engine doc list; package never complete, operating line freezes at day 275 |
| LM-2 | High | NEW | `get_lender_status` is a caller-input calculator, not a state read (zeros after filing) |
| LM-3 | High | NEW | `request_credit` trusts caller `rating`/`primePct`; rating events and prime do not constrain applications |
| LM-4 | High | NEW | Collateral pledge reports headroom but never raises the borrowing base/line; only blocks sales |
| LM-5 | High (design) | still-open | No profitability floor; cash earns nothing; liquidity management is purely defensive |
| LM-6 | Medium | NEW | Calibrated commercial-denial screen is advisory-only and degenerate (cash/cash, DSCR hardcoded 1.2) |
| LM-7 | Medium | NEW | Covenant rate step-up never read; operating-line interest hardcoded at 800 bps |
| LM-8 | Medium | NEW | `project_cash_flow` is payables-only; "cash flow" leg is historical, no receivables haircut/income |
| LM-9 | Medium | NEW | No agent tool exposes `buildBalanceSheetReport`; `get_financial_report` ignores a `report` argument |
| LM-10 | Low | NEW | High-severity payable-wall finance alert has no structured enabling tool and names a read tool |
| LM-11 | Low | NEW | No treasury/liquidity levers in `get_profit_levers` or the four-item opportunity slice |
| LM-12 | Low | NEW | `get_credit_status` ignores farm state; default call returns a misleading denial |

Status vocabulary: **FIXED** (verified in current source plus a probe), **still-open** (known cross-persona gap requiring external data/product decision), **NEW** (freshly derived in this audit). There are no prior per-scenario findings to mark FIXED.

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers`, observation cash-flow view, credit/lender reads |
| [stage-2-projection.md](stage-2-projection.md) | `project_cash_flow`, statement reports, payable-wall horizon, projection honesty, dry-run |
| [stage-3-borrowing.md](stage-3-borrowing.md) | Operating line, emergency micro, term applications, rating/prime, commercial denial/FSA fallback |
| [stage-4-servicing.md](stage-4-servicing.md) | Night interest accrual, term service, overdraft distress, repayment, payment tools |
| [stage-5-covenants.md](stage-5-covenants.md) | Covenant checks, collateral/liens, borrowing base, review windows, day-275 rollover |
| [stage-6-alerts.md](stage-6-alerts.md) | High-severity finance alerts, observation wiring, enabling tools, deadlines |
| [stage-7-solvency.md](stage-7-solvency.md) | Seed-1 365-day ledger, bankruptcy gate, profitability verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level fixes |

## Severity legend

- **Critical** — makes a headline treasury action unusable exactly when it matters (here: keeping the operating line at rollover).
- **High** — blocks or materially misleads a competent agent trying to keep the farm solvent; also used for design gaps needing external data.
- **Medium** — survivable but value-destroying, uncalibrated, or reports data that is not derived from real state.
- **Low** — deterministic but inconsistent detail that costs rounds or violates stated design.
