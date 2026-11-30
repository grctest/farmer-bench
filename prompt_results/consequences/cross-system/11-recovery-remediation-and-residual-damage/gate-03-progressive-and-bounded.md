# Gate 03 — Progressive and bounded

Cure, withdrawal, drying, repair, and replant time plus cost are bounded with integer settlement and no instant arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Drench efficacy | bounded cure probability per product | src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy |
| Withdrawal clock | sale blocked for course duration | src/farmbench/engine/food-safety.ts#herdWithdrawalActive |
| Contamination factor | field debit scaled and bounded | src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor |
| Drying estimate | time and energy bounded per lot | src/farmbench/engine/drying.ts#estimateDrying |
| Harvest moisture | field moisture estimated, not reset | src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct |
| Parts delay | repair delay days bounded | src/farmbench/engine/machinery.ts#repairPartsDelayDays |
| Downtime | calendar downtime bounded | src/farmbench/engine/machinery.ts#repairDowntimeDays |
| Gain bound | condition gain bounded per repair | src/farmbench/engine/machinery.ts#repairValueGainCents |
| Integer cents | all recovery cash in integer cents | src/farmbench/engine/ledger.ts#postLedgerEntry |
| No free reset | no path restores 100 for free | src/farmbench/engine/machinery.ts#repairMachine |

Verdict: Pass

Evidence class: source-verified
