# Stage 7: Profit and repeatability — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially repeatable** (lease + two rotation/rest cycles mechanically possible); economic viability **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Rent posts at due days | `leaseRentNight` `obligations-night.ts:282` (grazing structure ordinary rent) | source-verified | pass |
| Rotation/repeat cycles | `rotate_pasture` + `restPaddockGrowth` + 21-day gate `grazing.ts:390` | source-verified | pass |
| Terminal NAV | `scoreFarmRun` `engine/scoring.ts`; herd valuation via `livestockNavValueCents` | source-verified | pass |
| Fixed-seed 365-day run | no probe | not re-probed | cannot claim |

## Complete trace
- **Persistence**: field/paddock/lease state survives ticks; year-boundary lease expiry handled by `sweepExpiredLandEnterprises` for land enterprises; grazing leases use lease engine term fields.
- **Economics**: rent derived from clamped rates/AUM; no profitability claim from source alone.
