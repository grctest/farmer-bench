# Validity Evidence

This folder evaluates whether published benchmark results can be trusted: deterministic publication gates, methodology checks encoded as executable formulas, calibration coverage and late-band reports, metamorphic relations, counterfactual and exploit probes, competitor baselines, capability denials, disclosure/errata/retention handling, and the nightly harness with performance budgets. Nothing here mutates farm state; it reads runs, catalogs, and evidence bundles and reports pass/fail with explicit evidence strings.

| File                                                     | Purpose                                                                      |
| -------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [gates.ts](./gates.ts)                                   | Deterministic V1–V9 publication gates evaluated from explicit evidence.      |
| [methodology.ts](./methodology.ts)                       | Methodology formulas from the plans encoded as executable checks.            |
| [calibration.ts](./calibration.ts)                       | Catalog-implied crop-revenue checks against interim guardrail bands.         |
| [calibration-coverage.ts](./calibration-coverage.ts)     | Coverage reporting for calibration claims across domains.                    |
| [calibration-bands-late.ts](./calibration-bands-late.ts) | Late-season guardrail bands applied after canopy closure.                    |
| [metamorphic.ts](./metamorphic.ts)                       | Enumerated metamorphic relations aggregated across engine domains.           |
| [counterfactual.ts](./counterfactual.ts)                 | Counterfactual replay checks isolating intervention effects.                 |
| [exploits.ts](./exploits.ts)                             | Exploit-bot probes and the margin rule they must not beat.                   |
| [baselines.ts](./baselines.ts)                           | Operator baselines and heuristic-beatability checks.                         |
| [competitors.ts](./competitors.ts)                       | Competitor-arena evidence for relative net-asset-value reporting.            |
| [capabilities.ts](./capabilities.ts)                     | Forbidden agent capabilities mapped to the mechanisms that deny them.        |
| [bundles.ts](./bundles.ts)                               | Archive and bundle comparison evidence (M13-04, M13-07).                     |
| [evidence.ts](./evidence.ts)                             | Shared evidence row types and accumulation helpers.                          |
| [disclosure.ts](./disclosure.ts)                         | Disclosure completeness checks for published runs.                           |
| [errata.ts](./errata.ts)                                 | Versioned result corrections recorded without rewriting history.             |
| [retention.ts](./retention.ts)                           | Immutable evidence retention and discovery helpers (M13-06).                 |
| [nightly-harness.ts](./nightly-harness.ts)               | Deterministic randomized examples and driver samples with a blocking report. |
| [performance.ts](./performance.ts)                       | Performance budgets and measurement helpers for benchmark runs.              |

## Plan alignment and progress

This is the M13 validity track and the V1–V9 publication gates: `scripts/validity-gates.ts`, `scripts/methodology-check.ts`, and `scripts/calibration-report.ts` execute these checks in CI. Keep every gate deterministic on its inputs and cite the evidence (bundle, seed set, state/prompt/rules/tools/settings hashes) so failures are reproducible without re-running the full benchmark.
