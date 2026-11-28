# Stage 12: Resale, auction and NAV — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Private sale, auction and relist consume the same persisted condition truth and post cash once.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | See trace/evidence matrix. |
| Reachable | pass | source-verified | See trace/evidence matrix. |
| Executed | pass | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** none.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tools | `sell_machine`, auction/relist variants; `lienSaleGuard` gate. |
| Handler | `machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`; `lender.ts#lienSaleGuard`. |
| Engine mutation | Asset removed once; cash posted once; depreciation floor/noise/relist from published constants. |
| NAV | `scoring.ts#computeNav` counts either the asset or the proceeds, never both. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Resale from persisted condition/hours | source-verified | machinery.ts#resaleValueAtCondition, #realisticResaleValueCents | present |
| Auction fees and lien gate | source-verified | machinery.ts#auctionRealisedGrossCents; lender.ts#lienSaleGuard | present |
| NAV counts one side only | source-verified | engine/scoring.ts#computeNav | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; source-only audit makes no runtime-success claim.
