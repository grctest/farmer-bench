# Stage 7: Profit and repeatability — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially repeatable**; economic viability **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Notice/renewal path | `renewLeasesOnNoticeDay` `lease-engine.ts:1193` (F1 cross-year leakage) | source-verified | partial |
| Share settlement path | `settleDueCropShare` `lease-engine.ts:1022` removes item after posting | source-verified | pass |
| Tenant NAV/obligations | `scoreFarmRun` `engine/scoring.ts`, `contractedLeaseRentCents` used in NAV `scoring.ts:597,641` | source-verified | pass |
| 365-day fixed-seed run | no probe | not re-probed | cannot claim |

## Complete trace
- **Persistence**: lease agreements in `state.leases`, scheduled items cleaned at settlement; notices in `state.notices`.
- **Economics**: rent/share derived from catalog + ledger; no profitability claim from source alone.
