# Market data terminal (`market_terminal`) — current-source re-audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional — catalog, farm-wide install, price-topic noise reduction, sale-signal reach and residual NAV are live; duplicate farm-wide installs are not refused and the agent cannot see the terminal's marginal fidelity.** |
| Economic viability | **Not verifiable — no fixed-seed dispatcher probe authorized.** |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

## Entity under audit

`market_terminal` installed sensor (farm-wide, 12,000¢, noise 0.7, 1,825-day life). This is a fresh re-run: the target folder did not contain a prior deliverable, so all findings below were formed source-first from the current registry, handlers and engine.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| MD-01 | Medium | Duplicate farm-wide terminal installs are not refused |
| MD-02 | Low | Terminal benefit is not observable as a marginal band |
| MD-03 | Low | Residual valuation depends on a public-kind alias |

## Now-fixed / resolved

Prior/proposed gaps that do NOT reproduce in current source are listed in `findings-and-fixes.md` as RESOLVED-S items (catalog authority, no truth leak, residual ≤ cost, coverage-scoped benefits, duplicate-active guard). They are not counted as open findings.

## Stage index

Files: [1](stage-01-catalog-identity-acquisition.md), [2](stage-02-farm-wide-install.md), [3](stage-03-noise-reduction-authority.md), [4](stage-04-decision-reach.md), [5](stage-05-settlement-and-recurrence.md). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

| # | Stage | Bottom line |
|---|---|---|
| 1 | Catalog identity and acquisition | PASS |
| 2 | Farm-wide install | PARTIAL (MD-01) |
| 3 | Noise reduction authority | PASS |
| 4 | Decision reach | PASS |
| 5 | Settlement and recurrence | PARTIAL (MD-03) |

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Duplicate-install gap (MD-01/YM-02) remains open; economics not runtime-probed.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): MD-01/YM-02.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
