# Yield monitor (`yield_monitor`) — current-source re-audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional — catalog identity, purchase, field binding, noisy strip-trial/stand observation, residual NAV and year-boundary persistence are live; the advertised per-pass yield advice topic does not consult the monitor and duplicate installs are not refused.** |
| Economic viability | **Not verifiable — no fixed-seed dispatcher probe authorized.** |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

## Entity under audit

`yield_monitor` installed sensor (field device, 42,000¢, noise 0.6, 120-acre scope, 3,650-day life). This is a fresh re-run: the target folder did not contain a prior deliverable, so all findings below were formed source-first from the current registry, handlers and engine.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| YM-01 | Medium | Advertised per-pass yield fidelity is absent from `get_advice topic='yield'` |
| YM-02 | Low | Duplicate field installs are not refused |
| YM-03 | Low | NAV residual depends on a public-kind alias |

## Now-fixed / resolved

Prior/proposed gaps that do NOT reproduce in current source are listed in `findings-and-fixes.md` as RESOLVED-S items (catalog authority, no truth leak, residual ≤ cost, coverage-scoped benefits, duplicate-active guard). They are not counted as open findings.

## Stage index

Files: [1](stage-01-catalog-identity-acquisition.md), [2](stage-02-install-and-binding.md), [3](stage-03-honest-observation.md), [4](stage-04-decision-reach.md), [5](stage-05-settlement-and-recurrence.md). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

| # | Stage | Bottom line |
|---|---|---|
| 1 | Catalog identity and acquisition | PASS |
| 2 | Install and binding | PARTIAL (YM-02) |
| 3 | Honest observation | PASS |
| 4 | Decision reach | PARTIAL (YM-01) |
| 5 | Settlement and recurrence | PARTIAL (YM-03) |

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Duplicate-install gap (MD-01/YM-02) remains open; economics not runtime-probed.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): MD-01/YM-02.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
