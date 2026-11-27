# Flex and crop-share lease farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support: **partially functional** — lease creation, state-derived rent/share math, notice tracking, Night renewal and settlement are live; but notice keys leak across years, scheduled ids can be reused after settlement, and a shortfall still posts full rent without a receivable. Economic viability: **Not verifiable** by source alone.

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

Scope: lease terms and settlement only. Land purchase/sale and production depth are out of scope except where a lease term changes them.

## Stages
| # | Stage | File | Technical verdict |
|---|---|---|---|
| 1 | Orientation | stage-1-orientation.md | Fully functional |
| 2 | Terms and acquisition | stage-2-terms-and-acquisition.md | Partially functional |
| 3 | Rent and renegotiation | stage-3-rent-and-renegotiation.md | Partially functional |
| 4 | Notices and renewal | stage-4-notices-and-renewal.md | Partially functional |
| 5 | Crop-share and flex settlement | stage-5-crop-share-and-flex-settlement.md | Partially functional |
| 6 | Pasture terms | stage-6-pasture-terms.md | Fully functional |
| 7 | Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

Supporting: findings-and-fixes.md, verification.md.

## Current symbol owners
`engine/lease-engine.ts`: `createLeaseAgreement:158`, `LEASE_TERM_LENGTH_DAYS:268`, `LEASE_TERM_START_DAY:271`, `LEASE_TERM_END_DAY:274`, `payableLeaseInstallmentCents:354`, `leaseRentDueToday:334`, `cropShareSettlement:425`, `leaseStructureSettlement:470`, `settleDueCropShare:1022`, `CROP_SHARE_KIND:1019`, `flexLeaseRentCents:537`, `leaseImprovementCompensationCents:578`, `renegotiateLeaseRent:899`, `renewLeasesOnNoticeDay:1193`, `settleLeaseAuction:809`. Wrappers `engine/leases.ts#leaseRenews:25`, `#leaseNoticeRequiredDay:15`, `#cropShareSettlementCents:34`, `#missedNoticeRecurrenceDay:52`; `engine/lease-shared.ts#leaseInstallments:22`. Night `finance/obligations-night.ts#leaseRentNight:282`, `finance/lending-night.ts#settlementSweepsNight:105`.
