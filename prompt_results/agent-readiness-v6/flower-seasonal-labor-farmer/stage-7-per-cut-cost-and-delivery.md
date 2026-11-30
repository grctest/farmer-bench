# Stage 7 — Per-cut cost and delivery commitments (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Each cut carries a real labour charge; florist delivery slots and shortfall are live but not crew-linked.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| per-cut labour charge | `crop-completion.ts:1359-1399` `Flower cut labour` ledger line | source-verified | **SL-04 fixed** |
| hiring/onboarding cost basis | `hiringCostCents`, `onboardingHoursFactorForWorker`, wage bands | source-verified | supported |
| florist slots / shortfall | `specialty-contracts.ts:962-964`, `specialtyShortfallCents` (`:1036`) | source-verified | supported |
| standing / capacity | `directCapacityRemaining`, `buyerStandingBlock` (`market-channels.ts:359`) | source-verified | **AUD-03 fixed** |
| crew-to-delivery binding | no seam from `setStandingDuty` to florist slots | source-verified | **SL-05 (open)** |
| cull from rushed cut | `flower_cull` channel (`markets.json:108-122`) | source-verified | **SL-06 fixed** |

**Trace:** cut → labour ledger line → graded lot → sale → florist contract shortfall priced from committed quantity. A short crew cannot emit a priced delivery miss tied to cutting (SL-05).

**Verdict: partial — SL-05 (Medium).** Fix and regression scenarios in `findings-and-fixes.md`. Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: SL-05 open — `setStandingDuty` accepts only generic care/spray duties. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
