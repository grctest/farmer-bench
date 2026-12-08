# Diversified / ancillary-income farmer audit

Audit of the non-traditional revenue tech tree: agritourism, field-to-energy,
biogas/digestate, off-farm/custom work, and their NAV and exit behavior over a
365-day season.

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`/check chain/model provider run)

## Overall verdict: **Partially functional**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**.

Technical support: each revenue path is registered once, derives its economics
from state, and settles through the ledger; power export has a canonical name and a
documented alias that share one engine. Two consistency defects remain: a retired
energy site can leave an unattributed payable, and the alias returns a different
result code for the same empty-meter condition.

Economic result: **not established**. No runtime run; no persona-profitability claim.

Enhancement pass: F18-A corrected (the payable is still in NAV via accounts_payable; only the decommission attribution and reported residual are wrong), F18-B confirmed, one new Medium added (energy retirement forfeits structure resale proceeds). Counts: 1 confirmed / 1 corrected / 0 invalidated / 1 new. Runtime not re-probed.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source-supported) |
| 2. Agritourism | [stage-2-agritourism.md](stage-2-agritourism.md) | Fully functional (source-supported) |
| 3. Field-to-energy | [stage-3-field-to-energy.md](stage-3-field-to-energy.md) | Fully functional (source-supported) |
| 4. Biogas | [stage-4-biogas.md](stage-4-biogas.md) | Fully functional (source-supported) |
| 5. Ancillary / custom work | [stage-5-ancillary-custom-work.md](stage-5-ancillary-custom-work.md) | Fully functional (source-supported) |
| 6. Monetization, exit and NAV | [stage-6-monetization-exit-nav.md](stage-6-monetization-exit-nav.md) | Partially functional (Medium liability attribution) |
| 7. Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not verifiable (no runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)  
Verification: [verification.md](verification.md)

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 (was 1) |
| Low | 1 |
