# Prepaid information subscriptions — current-source re-audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional — all four feeds purchase, expire and scope fee/lag/noise benefits to covered sources, and bulk feeds are live; expired records accumulate against the cap and the advice path gives no renewal hint.** |
| Economic viability | **Not verifiable — no fixed-seed dispatcher probe authorized.** |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

## Entity under audit

the four `SUBSCRIPTION_CATALOG` feeds: `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk`. This is a fresh re-run: the target folder did not contain a prior deliverable, so all findings below were formed source-first from the current registry, handlers and engine.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| PS-01 | Low | Expired subscription records accumulate against the cap |
| PS-02 | Low | Expired feed benefit ends without a renewal hint on the advice path |
| PS-03 | Verdict-level | Economic viability is not verifiable without an authorized probe |

## Now-fixed / resolved

Prior/proposed gaps that do NOT reproduce in current source are listed in `findings-and-fixes.md` as RESOLVED-S items (catalog authority, no truth leak, residual ≤ cost, coverage-scoped benefits, duplicate-active guard). They are not counted as open findings.

## Stage index

Files: [1](stage-01-catalog-identity.md), [2](stage-02-purchase-and-term.md), [3](stage-03-coverage-scoped-benefit.md), [4](stage-04-lag-and-visit-cost.md), [5](stage-05-expiry-and-recurrence.md). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

| # | Stage | Bottom line |
|---|---|---|
| 1 | Catalog identity | PASS |
| 2 | Purchase and term | PASS |
| 3 | Coverage-scoped benefit | PASS |
| 4 | Lag and visit cost | PASS |
| 5 | Expiry and recurrence | PARTIAL (PS-01, PS-02) |
