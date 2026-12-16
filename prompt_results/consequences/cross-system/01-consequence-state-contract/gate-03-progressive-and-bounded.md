# Gate 3 - Progressive and bounded

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Progression clocks exist and clamp: `src/farmbench/engine/soil.ts#advanceWeedSeedbank` clamps 0..1; `#decayHerbicideCarryover` clamps 0..1 with a 0.5/day ceiling; `src/farmbench/engine/care.ts#careStatus` caps feed penalty at 2/day and water at 3/day; `src/farmbench/engine/machinery.ts#applyMachineWear` caps wear at 5 points/pass.
- Integer settlement: money helpers go through `src/farmbench/core/money.ts#roundHalfEvenRatio` and `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Gap F-01-01 (Medium)**: the deep-compaction carryover disclosed to the agent is not applied to state. `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9) is used only inside `#deepCompactionCarryover`, whose only caller is the read-only `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`. `field.deepCompaction` is written only by tillage/harvest (`src/farmengine/crop-operations.ts:1920` equivalent `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/crop-completion-harvest.ts`) and priced by `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`, so a 365-day rollover never applies the published 0.9/year decay. The alert data is stamped `settlementInput: true` while its carried factor has no settlement writer.
- **Gap F-01-03 (Medium)**: the per-tick cap on waste-spill liability is stamped once per spill per crop year, not per tick. `src/farmbench/engine/waste-system.ts#wasteLiabilityStamp` keys on `(spillId, yearIndex)`, and `#advanceWasteNightTick` passes `alreadyPostedCents: 0` to `#wasteNightLiabilityAccrualCents`, so a liability above `#WASTE_NIGHT_LIABILITY_CAP_CENTS` (50,000) never accrues its remainder within that year even though the published comment describes accrual "across ticks".

No unbounded integer or arbitrary reset was found in the sampled clocks.
