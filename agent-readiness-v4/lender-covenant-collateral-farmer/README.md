# Lender-covenant and collateral farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a 365-day season as a **covenant keeper** — reading tests/headroom, filing a complete lender package, pledging/releasing collateral, pricing guarantees, and preserving credit — through FarmBench's public tool surface. v4 re-derives every v3 finding against current source; the v3 folder, `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) were consulted so applied fixes are credited, not re-reported as open.

## Scope

- **In scope:** the four-phase/365-day clock; covenant tests and remedies; eligible collateral/borrowing base/advance rates; pledge/lien-release/lien-sale-guard; lender package and review windows (day-275 rollover, day-306 check); guarantee pricing; credit decisions/rating/denial and distress interaction; NAV/bankruptcy settlement.
- **Out of scope (prompt §5):** household life and succession; daily cash positioning, production depth, marketing and land expansion except where a lender decision directly changes them.

## Method

1. Read `prompts/43-lender-covenant-collateral-farmer.md` in full; read v3 README/findings and all seven stage docs; consulted `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 finding and confirmed the current symbol/line (no v3 line number trusted).
3. Ran one light fixed-seed probe (`createRun({seed:'1'})` → `createSession` → `invokeTool`, script under `/tmp/opencode/probe-v4-lender.ts`) covering package filing, lender status and caller-arg rejection. Day-275/306 Night windows and guarantee economics were **source-verified, runtime not re-probed**.
4. Citations use `src/<path>:<line>` or `src/<path>#<symbol>`.

## Fresh bottom line

The v3 audit's central criticism — that the lender engine was live but the tool/observability layer around it was broken — is **largely fixed**. A seed-1 probe confirms `file_lender_package` now accepts all six engine-recognized documents (`filedCount:6`), `get_lender_status` is state-derived (real NAV 21,134,000c, seven per-test `covenantResults`, state `covenantInputs`, `whatIf:false` by default), and `request_credit` ignores caller `rating`/`primePct` (`ignoredArgs:['rating','primePct']`, rate 1,200 bps). Source confirms: lender status uses `borrowingBaseFromState`, eligible collateral now includes owned-land equity, pledges feed the operating-line draw cap, one 60% advance rate is used everywhere, government-direct prerequisites and supplier holds are state-derived, the covenant spread step-up is read by Night interest, product processing lags are honored, re-filing is additive, and the reference year is profitable on seeds 2–3 but unprofitable on seed 1, with published profitability flags verified bidirectionally against recomputed profit.

**Still open:** guarantee pricing remains a read-only calculator with no fee/rate/unlock mutation (LC-6); observation still exposes no lender deadlines or enabling tools (LC-15); scoring remains lien-agnostic (LC-16); and the calibrated denial screen is computed and reported but does not gate approval (LC-10 residual). Verdict: bankability is now **reachable and honestly reported through the public surface**; the residual gaps are an unwired guarantee mutation, lender-blind observation, and advisory-only economics.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| LC-1 | Critical | FIXED | Package tool now uses `LENDER_PACKAGE_DOCUMENTS`; a complete, line-preserving package is fileable (probe-confirmed). |
| LC-2 | High | FIXED | `documents`, `collateralValueCents`, `whatIf`, `filedDocuments` merged into every fallback schema. |
| LC-3 | High | FIXED | `get_lender_status` is state-derived with per-test results; overrides gated behind `whatIf` (probe-confirmed). |
| LC-4 | High | FIXED | State-derived borrowing base used by tools; owned-land-equity collateral bucket added. |
| LC-5 | High | FIXED | Pledges raise the draw cap; one 60% advance rate; pledge value derived from the asset. |
| LC-6 | High | still-open | Guarantees remain calculator-only: no fee posted, no rate discount, no unlocked credit. |
| LC-7 | High | FIXED | Government-direct prerequisites derived from filed markers/farm plan; caller flags ignored. |
| LC-8 | High (design) | PARTIAL | Published flags verified bidirectionally; seed 1 unprofitable, seeds 2–3 profitable; bankability reward still absent (see LC-16). |
| LC-9 | Medium | FIXED | Rating/prime derived from state; caller values reported in `ignoredArgs` (probe-confirmed). |
| LC-10 | Medium | mostly FIXED | Denial screen & FSA fallback computed from real state and reported; not gating approval. |
| LC-11 | Medium | FIXED | Covenant spread step-up read by Night interest rate. |
| LC-12 | Medium | FIXED | Per-product processing lags honored for B/C; A short lag preserved. |
| LC-13 | Medium | FIXED | Supplier hold matched by prefix when no supplier named. |
| LC-14 | Medium | FIXED | Re-filing a package is strictly additive. |
| LC-15 | Medium | still-open | Observation still blind to lender deadlines; covenant/distress notices lack enabling tools. |
| LC-16 | Low | still-open | Scoring has no lien/collateral bucket; clean covenant record earns no NAV advantage. |

Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Covenant status, borrowing base, eligible collateral — what the agent can see |
| [stage-2-covenant-tests.md](stage-2-covenant-tests.md) | Covenant evaluation, waiver/default, spread step-up |
| [stage-3-collateral.md](stage-3-collateral.md) | Pledge/release, lien guard, borrowing base and advance rate |
| [stage-4-review-windows.md](stage-4-review-windows.md) | Package status, filing vocabulary, day-275 rollover |
| [stage-5-guarantees.md](stage-5-guarantees.md) | Guarantee pricing, FSA-guaranteed credit |
| [stage-6-distress-interaction.md](stage-6-distress-interaction.md) | Overdraft, emergency micro, rating events, supplier holds |
| [stage-7-credit-access.md](stage-7-credit-access.md) | Fixed-seed credit access, denial screen, profitability verdict |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

Each stage follows **intent (lat.md) → current state (source/probe) → broken/missing now → exact fix**.

## Severity legend

- **Critical** — makes a headline lender action unusable exactly when it matters; **High** — blocks or materially misleads a bankable strategy; **Medium** — survivable but value-destroying or advisory-only; **Low** — deterministic detail that costs rounds.
- Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
