# Stage 6 — Payback

Does energy capital genuinely pay back over a season (`energyPaybackYears`)?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `energyPaybackYears` (`diversified-enterprises.ts:379`) |
| Reachable | Yes | Tool data (`diversification.ts:459`) and conversion data (`709`) |
| Executed | Yes | Pure ratio |
| Effective | Partial | Ignores metered output |
| Observable | Yes | Returned as `paybackYears` |
| Settled | n/a | Advisory |
| Repeatable | Yes | Constant |

## Per-stage trace

- `energyPaybackYears = capitalCentsPerAcre / annualRevenueCentsPerAcre`
  (`diversified-enterprises.ts:379-382`).
- Solar: 900,000 / 120,000 = 7.5 years.
- `annualRevenueCentsPerAcre` is a fixed constant (`ENERGY_ECONOMICS`,
  `diversified-enterprises.ts:84-92`); it is not the metered settlement value,
  which depends on season radiation, capacity factor and condition.

## What works

A payback figure is published and consistent between conversion and status.

## What is broken/missing

Payback uses the flat contract constant, not the metered output that actually
settles, and ignores structure condition and the 50% grid-export split, so it
can disagree materially with realised revenue (finding H2).
