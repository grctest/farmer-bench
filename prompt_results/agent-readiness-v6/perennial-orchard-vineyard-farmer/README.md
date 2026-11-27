# Perennial orchard/vineyard farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support: All eight block tools are registered once; establishment, wrap-around care, advisory yield recording, harvest, graded fruit sale and salvage exit reach real handlers with state-derived gates. A one-year-bearing `strawberry` profile now provides a real in-window monetization path, but the four personas named in the prompt (apple/grape/peach/cherry) still cannot bear inside 365 days; this is disclosed via `noMonetizationPath`/`paybackBeyondHorizon` and is a product boundary, not a runtime defect.

Economic viability: Not verifiable from source alone. Bearing-age impossibility for apple/grape/peach/cherry is source-derived arithmetic; no fixed-seed 365-day profitable orchard run was measured and no runtime probe was run.

## Persona parameters and evidence policy

- Seed: --seed 1 (persona parameter recorded; dispatcher run NOT executed)
- Ruleset: standard; livestock detail: herd; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. Nothing is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Perennial block establishment, care, yield recording, harvest, fruit sale and exit within one season. Annual agronomy, livestock and marketing depth are out of scope except where a block interacts.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Establishment | Fully functional by source | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 | Annual care | Fully functional by source | [stage-3-annual-care.md](stage-3-annual-care.md) |
| 4 | Yield path | Fully functional by source | [stage-4-yield-path.md](stage-4-yield-path.md) |
| 5 | Monetization | Partially functional | [stage-5-monetization.md](stage-5-monetization.md) |
| 6 | Exit | Fully functional by source | [stage-6-exit.md](stage-6-exit.md) |
| 7 | Profit and boundary | Not verifiable (immunity proven for four profiles) | [stage-7-profit-and-boundary.md](stage-7-profit-and-boundary.md) |

## Top open issues

1. F17-01 (**High**) — The four persona profiles have `bearingAgeYears` 4 (apple), 3 (grape), 3 (peach) and 5 (cherry), while `harvestBlock` rejects `age < bearingAgeYears` and the scored horiz

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
