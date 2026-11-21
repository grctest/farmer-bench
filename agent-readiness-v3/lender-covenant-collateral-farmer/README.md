# Agent readiness review v3 — the lender-covenant and collateral farmer

Fresh re-analysis of whether an AI agent can run a 365-day FarmBench season through the public tool surface using one narrow strategy: lender-relations stewardship (read covenant tests and headroom, file a complete review package inside the review window, pledge and release eligible collateral, keep liened assets saleable only with consent, price guarantees, and preserve term/operating credit). This is a genuine re-derivation from current source and seed-1 probes, not a copy of a prior audit. No `agent-readiness/` or `agent-readiness-v2/` folder exists for this scenario; the v3 `liquidity-manager-farmer` sibling was read only as background context and every claim below was re-verified against current code.

## Scope

- **In scope:** the four-phase/365-day clock; covenant evaluation and remedies (`LENDER_COVENANTS`, `checkLenderCovenants`, `covenantRemedy`); eligible collateral, borrowing base and advance rates; pledge/lien-release/lien-sale-guard; lender package and review windows (`lenderPackageStatus`, `lenderReviewWindowOpen`, day-275 rollover); guarantee pricing (`GUARANTEE_FEE_BPS`, `guaranteePricingCents`); credit decisions, rating/prime, commercial denial and FSA fallback; distress interaction (overdraft, emergency micro, rating events); and NAV/bankruptcy settlement over a fixed-seed year.
- **Out of scope (prompt section 5):** household life and post-death succession; daily cash positioning, production depth, marketing strategy, and land expansion except where a lender decision directly changes them. The lens is whether lender relations are live and economical.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`). Focus: `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/scoring.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/agent-readiness.md`.
2. Adopted the persona with fixed seed `1`, no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool` (`/workspace/.tools/bun`, workdir `/workspace/farmer-bench`), reading live state from `session.run.state` and checking `assertStateInvariants`, `assertLedgerBalanced` and `computeNav` at checkpoints. Synthetic day overrides were applied in-memory only (never engine code) for the day-275/day-306 windows, exactly as in the sibling audit.
3. Traced every section-3 stage for exposure, reachability and real state mutation/settlement; verified every section-4 symbol against current source (no v1/v2 line numbers trusted).

Probe files (outside the repository): `/tmp/opencode/probe-lender-{discover,covenants,credit,wiring,lien,year}.ts`. All numbers come from seed-1 dispatcher runs; the only injections are in-memory `clock.day = 275/306` overrides and direct engine-helper calls on a throwaway state.

## Bottom line (FRESH)

**The lender engine is largely live when called directly: `checkLenderCovenants` evaluates all seven published tests and posts a real waiver fee and markers on breach; `pledge_collateral`/`release_lien`/`lienSaleGuard` mutate state and the guard demonstrably blocks `sell_spot`; emergency micro draws, returned-payment rating events and the day-275/306 Night wiring all work and keep the ledger balanced.** A full seed-1 covenant-keeper year stays solvent (`bankruptcyReason === null`, no negative-cash or insolvency days, balanced ledger) and ends at NAV 21,153,013c from 26,586,000c — a −5,432,987c loss that matches the published reference within the single $250 covenant waiver fee.

**What breaks the strategy is the tool/observability layer around that engine.** The agent cannot see covenant tests, thresholds or headroom (the one `get_lender_status` readout is a caller-input calculator), cannot actually file a complete lender package (the tool's document vocabulary shares only one name with the engine's required list, and the provider schema does not even expose the `documents` argument), and a filed incomplete package *freezes the operating line to current debt* at day 275 — to **zero** on a debt-free farm. Pledging collateral reports $12k of headroom but never raises the line; guarantee pricing is a read-only calculator that charges no fee and unlocks no credit; government-direct credit cannot be approved from real state because no tool writes the required cash-flow filing; and the calibrated denial screen, rate step-up and per-product lags are dead seams. Bankability is therefore neither rewarded nor correctly enforced through the public surface.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LC-1 | Critical | NEW | `file_lender_package` document vocabulary ≠ engine's; package never complete, so the day-275 rollover freezes the line to current debt (0 when debt-free) |
| LC-2 | High | NEW | Provider-facing schema for `file_lender_package` omits `documents`; a conforming native tool caller cannot file anything |
| LC-3 | High | NEW | `get_lender_status` is a what-if calculator; no state-derived covenants, thresholds, headroom or package status reach the agent |
| LC-4 | High | NEW | Eligible-collateral/borrowing-base helpers are dead code; land tenure and mortgages never feed collateral; observation has no lender view |
| LC-5 | High | NEW | Pledging collateral reports headroom but never raises the line; two conflicting advance rates (60% vs 70%) |
| LC-6 | High | NEW | Guarantee pricing is calculator-only: no fee charged, no rate discount, no unlocking of denied credit |
| LC-7 | High | NEW | `government_direct` credit is unreachable from real state; only a caller-supplied `cashFlowProjectionFiled` flag approves it |
| LC-8 | High (design) | still-open | No profitability floor; bankability earns no score reward and a covenant-keeper year still loses ~$5.43M |
| LC-9 | Medium | NEW | `request_credit` trusts caller `rating`/`primePct`; an agent can self-certify A at 0% prime for 250 bps |
| LC-10 | Medium | NEW | Calibrated commercial-denial screen is degenerate and advisory-only; `fsaFallbackProduct` has no callers |
| LC-11 | Medium | NEW | Covenant rate step-up is written but never read; operating-line interest hardcoded at 800 bps |
| LC-12 | Medium | NEW | Published per-product processing lags are ignored (everything non-special gets 3/7 days) |
| LC-13 | Medium | NEW | Supplier hold is bypassed by omitting the caller-supplied `supplierId` |
| LC-14 | Medium | NEW | Re-filing a lender package silently drops previously filed documents that appear in the new submission |
| LC-15 | Medium | NEW | Observation never surfaces covenant/review/headroom deadlines; covenant notices carry no enabling tool |
| LC-16 | Low | NEW | Scoring has no lien/collateral treatment; pledged assets are valued identically in both NAV bases |

Status vocabulary: **FIXED** (verified in current source plus a probe), **still-open** (known cross-persona gap requiring external data/product decision), **NEW** (freshly derived in this audit). No prior per-scenario findings exist to mark FIXED; LC-8 is carried as still-open because it is the documented cross-persona profitability gap.

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Covenant status, borrowing base, eligible collateral — what the agent can see (`get_lender_status`, `buildObservation`) |
| [stage-2-covenant-tests.md](stage-2-covenant-tests.md) | `covenantResults`, `checkLenderCovenants`, `covenantRemedy`, waiver/default, step-up |
| [stage-3-collateral.md](stage-3-collateral.md) | Pledge/release, lien-sale guard, borrowing base and advance rates |
| [stage-4-review-windows.md](stage-4-review-windows.md) | `lenderPackageStatus`, `file_lender_package`, review timing, day-275 rollover |
| [stage-5-guarantees.md](stage-5-guarantees.md) | `GUARANTEE_FEE_BPS`, `guaranteePricingCents`, government-guaranteed credit |
| [stage-6-distress-interaction.md](stage-6-distress-interaction.md) | Overdraft distress, emergency micro, rating events, supplier holds |
| [stage-7-credit-access.md](stage-7-credit-access.md) | Seed-1 365-day credit access, remedies, bankruptcy and the profitability verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level fixes |

## Severity legend

- **Critical** — makes a headline lender action unusable exactly when it matters (here: keeping the operating line at rollover).
- **High** — blocks or materially misleads a competent agent trying to stay bankable; also used for design gaps needing external data.
- **Medium** — survivable but value-destroying, uncalibrated, or reports data not derived from real state.
- **Low** — deterministic but inconsistent detail that costs rounds or violates stated design.
