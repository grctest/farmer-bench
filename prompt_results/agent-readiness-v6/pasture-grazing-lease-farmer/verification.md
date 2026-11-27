# Verification — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Overall verdict
- Technical support: **Partially functional** (orientation, rotation, growth/rest pass; leasing, stocking, reserves partial).
- Economic viability: **Not verifiable** — no fixed-seed run or rent-vs-condition valuation.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `leasesToolEntries` `registry/leases.ts:222`; `housingToolEntries` `registry/housing.ts:734`; `establish_paddock` exists |
| Reachable | pass | `lease_pasture` materializes grazable field `registry/leases.ts:1081-1109`; owner/field binding `:979-1016` |
| Executed | pass | gates `checkRotation:361`, `grazePaddock:221`; tick stocking `livestock-tick.ts:942-975` |
| Effective | partial | rest/parasite/ceiling recovery live; intake/density mismatch (F1) |
| Observable/recoverable | pass | `check_rotation`, fence repair, water heat; misleading ignoredArgs (F2) |
| Settled/durable | pass | `leaseRentNight:282`; NAV via `scoreFarmRun`; paddock cap gap (F3) |
| Repeatable/economical | not verifiable | two rotation cycles mechanically supported; no run |

## Symbol-location audit
All prompt-cited symbols resolved in current source. `manureHandlingEconomics` owner is `engine/grazing.ts:680` (not `housing-grazing.ts`, as the prompt warns). `allocateSequentialShares` is `livestock-reserves.ts:526` (live caller `:676`). `failedInfrastructureKinds` `infrastructure-assets.ts:722` with live caller `housing.ts:431`. No stale-path findings; `establish_paddock` exists despite the prompt's caution.

## Probe limitations
No runtime/test/provider probe; seed/ruleset/opening/horizon not re-probed (365-day horizon is design context). Line numbers from 2026-11-27 reads; parallel edits may shift them.
