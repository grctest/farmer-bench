# Perennial orchard / vineyard farmer audit

Boundary-test audit of a perennial block farmer (apple, grape, peach, cherry or
first-year strawberry) establishing, caring for, harvesting, selling and exiting a
block within one 365-day scored season.

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`/check chain/model provider run)

## Overall verdict: **Partially functional**

Enhancement pass: original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Counts: confirmed 1, corrected 0, invalidated 0, new 2. Runtime not re-probed.

Technical support: establishment, care, harvest, sale and exit are source-wired with
NAV, quality and lien gates. The persona is structurally constrained: for apple,
grape, peach and cherry the bearing age exceeds the 365-day horizon, so no harvest
or sale is reachable in-year for a newly established block. Only the first-year
strawberry profile bears inside the horizon.

Economic result: **not established**. No runtime run; no persona-profitability claim.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source-supported) |
| 2. Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Fully functional (source-supported) |
| 3. Annual care | [stage-3-annual-care.md](stage-3-annual-care.md) | Fully functional (source-supported) |
| 4. Yield path | [stage-4-yield-path.md](stage-4-yield-path.md) | Partially functional (juvenile gate) |
| 5. Monetization | [stage-5-monetization.md](stage-5-monetization.md) | Partially functional (unreachable for 4 crops) |
| 6. Exit | [stage-6-exit.md](stage-6-exit.md) | Fully functional (source-supported) |
| 7. Profit and boundary | [stage-7-profit-boundary.md](stage-7-profit-boundary.md) | Not verifiable (no runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)  
Verification: [verification.md](verification.md)

## Finding summary

| Severity | Count | After enhancement pass |
| --- | --- | --- |
| Critical | 0 | 0 |
| High | 1 | 1 (F17-A, confirmed) |
| Medium | 0 | 0 |
| Low | 0 | 2 (NEW-01, NEW-02) |
