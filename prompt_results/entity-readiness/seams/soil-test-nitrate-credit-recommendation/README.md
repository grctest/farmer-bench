# Soil test -> nitrate credit -> recommendation seam - three-entity readiness audit

Prompt: `prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`

Evidence base: **source-only**; no dispatcher probe, no test run, no model provider.
Fixed setup for any future probe: seed **42**, current ruleset (`realism_v1`),
opening scenario "standard diversified farm", horizon **365 days**.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The measurement is genuinely
  state-derived (composites are seeded from `field.soil`, no caller nitrate),
  the Night settlement stamps each test so it cannot settle twice, and the
  advice and fertiliser-order paths feed the same `soilTestNitrateCredit`
  measurement into `authoritativeCreditedNRecommendation`. But the Night
  settlement still writes the measured nitrate back into the pool it was
  sampled from (capped at the measured stock, so bounded but not eliminated),
  the order path decays freshness differently from the advice and settlement
  paths, and sampling labour is optional.
- **Economic result: Not demonstrated, potentially over-credited.** The
  settlement can restore up to the measured nitrate stock after crop uptake
  while the recommendation also subtracts the same credit; a test costs
  1,500c/composite and no seeded run measures the payoff.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-measurement-authority.md](stage-01-measurement-authority.md) | 1. Measurement authority |
| [stage-02-one-shot-credit.md](stage-02-one-shot-credit.md) | 2. One-shot credit |
| [stage-03-recommendation-authority.md](stage-03-recommendation-authority.md) | 3. Recommendation authority |
| [stage-04-application.md](stage-04-application.md) | 4. Application |
| [stage-05-quality-grade.md](stage-05-quality-grade.md) | 5. Quality and grade |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 0 - Medium 3 - Low 3. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Measurement authority | pass | pass | pass | pass | pass | pass | functional |
| 2 One-shot credit | pass | pass | pass | partial | partial | pass | partially functional |
| 3 Recommendation authority | pass | pass | pass | partial | pass | pass | partially functional |
| 4 Application | pass | pass | pass | pass (advisory rate) | pass | pass | functional |
| 5 Quality and grade | pass | pass | pass | pass | pass | pass | functional (doc drift) |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Composite cost | 1,500c each; `max(1, ceil(acres/20))` standard, 2.5-acre cells grid | `soil-test.ts:17`, `:227-241` | yes |
| Sample depth / cores | 15 cm; 15 cores (7 grid) | `soil-test.ts:19`, `:21`, `:25` | yes |
| Turnaround | 1/2/3 business days, 25/60/15 split | `soil-test.ts:318-323` | yes |
| Nitrate half-life | 30 days, only under active growth | `soil-test.ts:29`, `:514-517` | yes |
| Credit settlement | Night path, stamped once | `soil-test.ts:527-575`, `strip-trials.ts:332` | yes |
| Recommendation authority | `authoritativeCreditedNRecommendation` | `nutrient-recommendations.ts:462-483` | yes |
