# Gate 2 - Immediate and stateful

First material effect changes persisted structure/asset condition, stored
lots, fuel reserve/grade, power state, shelter/capacity or liability.

## First persisted mutations (source-verified)

| Trigger | First mutation |
|---|---|
| Storm/flood | structure/asset `condition`, `resaleValueCents`, accumulated `stormDamagePct`, event stamp |
| Structure wear | condition down every 30 days |
| Failed bin | linked asset `failed`; stored lot spoilage multiplier rises at Night |
| Fuel leak | diesel lot quantity down, tank condition, containment+cleanup ledger once per tank/year/day |
| Contaminated/wrong-grade fuel | lot quality stamp; burn uplift; outlet gate refusal |
| Grid outage | power seam `gridUp: false`, `outageDaysRemaining` bounded; generator fuel drawn nightly |
| Greenhouse fault | climate seam fault window and residual debit |
| Protected energy | utilities/cash posting when affordable |
| Repair | structure condition up, resale recomputed, `stormDamagePct` scaled down |
| Sale | structure removed, references cleared, cash/structures/income postings |

## Verdict

Every reachable trigger mutates persisted state. The protected-energy skip
(F2) leaves no record, which is the defect.
