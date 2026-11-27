# Pasture and grazing-lease farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support: **partially functional** — per-acre/AUM leases materialize grazable fields, rotation gates and rest/parasite recovery are live, and stocking pressure reaches the tick; but field-pasture intake uses only the first field while density sums all acres, and the lease result mislabels consumed rate inputs as ignored. Economic viability: **Not verifiable** without a fixed-seed season.

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

Scope: leased grass and rotation only. Cropland leases, purchased feed, breeding and marketing are out of scope except where a grazing decision changes them.

## Stages
| # | Stage | File | Technical verdict |
|---|---|---|---|
| 1 | Orientation | stage-1-orientation.md | Fully functional |
| 2 | Leasing | stage-2-leasing.md | Partially functional |
| 3 | Rotation and enabling | stage-3-rotation-and-enabling.md | Fully functional |
| 4 | Growth and recovery | stage-4-growth-and-recovery.md | Fully functional |
| 5 | Stocking | stage-5-stocking.md | Partially functional |
| 6 | Reserves and condition | stage-6-reserves-and-condition.md | Partially functional |
| 7 | Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

Supporting: findings-and-fixes.md, verification.md.

## Current symbol owners
`parcel-transfers.ts#grazingLeaseCents:208`; `leases.ts#createLeaseAgreement:158`; `tools/registry/leases.ts#leasesToolEntries:222`, `lease_pasture` handler `:942-1141`; `grazing.ts`: `PADDOCK_REST_DAYS_REQUIRED:80`, `RESIDUAL_MIN_CM:82`, `checkRotation:361`, `grazePaddock:221`, `restPaddockGrowth:298`, `PARASITE_DECAY_PER_REST_DAY:92`, `manureHandlingEconomics:680`; `housing-grazing.ts`: `AU_PER_HEAD_BY_SPECIES:39`, `stockingDensityAuHa:98`, `overstockingConditionPenalty:113`, `overstockingMortalityUplift:130`, `pastureGrowthKgHa:56`, `grazingDaysAvailable:76`; `livestock-tick-helpers.ts#pastureIntake:126`; `livestock-tick.ts#advanceHerdForTick:663` (stocking `:942-975`); `livestock-reserves.ts#reserveCoverageDays:272`, `#allocateSequentialShares:526`, `#conditionDrift:136`; `tools/registry/housing.ts#housingToolEntries:734`.
