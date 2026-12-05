# 105 Stage 5 — Settlement

Question: does each enterprise's output mint and settle once, are shared costs allocated once, and does NAV hold all three asset buckets with no double count?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | Per-enterprise outputs settle through their own tools (milk collect, produce/greenhouse lots, honey) into inventory lots + ledger | Pass |
| Reachable | Ancillary/shared caps live: `phaseAncillaryCapCents`/`cappedAncillaryIncomeCents` (lat enterprise-economics#Ancillary income) bound farm-level ancillary claims per phase | Pass |
| Executed | Work-order completion posts fuel/wear once per order (`postWorkOrderCosts`, `scheduler/index.ts:1865-1942`, memo `${order.id} costs`); labour accrues once via daily cycle (stage 2); automation labour once per night (stage 4) | Pass at farm level |
| Effective | Outputs are lot-bound and state-priced (lat scoring#Settlement trust boundaries: caller prices rejected/ignored across outlets); shared costs debit the single farm cash once — no triple-charging found | Pass at farm level |
| Observable | Ledger memos identify work orders but carry no enterprise key; `get_action_capacity`/enterprise status report farm aggregates | Partial → F105-01 |
| Settled/durable | NAV single fold `navCore→assembleNav` (`scoring.ts:679-788`): livestock (:591-594), apiary (:604-607), structures incl. greenhouse/energy structures (:584-590), machinery, automation capital (:613,697) each counted once; audit sub-buckets (`infrastructureAssetNavCents` etc.) are inside structures/obligations but excluded from totals (:760-763) — no double count. Land-enterprise duplicate receivable removed (lat scoring#NAV and outcomes) | Pass |
| Repeatable | Second season/cycle reuses same guards (annual stamps, lot consumption); invariants hub re-validates seams each tick (`assertStateInvariants`) | Pass (runtime not probed) |

**Stage verdict: Farm-level settlement/NAV fully functional (source-verified); per-enterprise cost allocation absent (F105-01, Medium). Runtime not re-probed.**
