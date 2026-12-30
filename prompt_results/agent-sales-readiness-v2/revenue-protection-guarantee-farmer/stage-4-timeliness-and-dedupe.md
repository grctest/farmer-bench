# Stage 4 — Timeliness and dedupe

## Question

Does `rmaClaimTimeliness` and the policy claim key allow exactly one earned indemnity per year across a multi-day loss?

## What works

`rmaClaimTimeliness` is a live authority, not an orphan:

- `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` calls it with the derived/validated `lossDay` and `reportedDay`.
- A loss after the Dec 10 run-day cutoff (`rmaDeadlineRunDay(RMA_DEADLINES.dec10CutoffDay)`) is late even if reported within 72 hours.
- A report more than three days after loss is late with reason `late_72_hour_notice`.
- `report_crop_loss` rejects a second claim for the same policy-year with `ALREADY_FILED` (`policy.claimYearIndex === yearIndex`), so a multi-day weather event cannot produce a second crop-loss notice.
- It also rejects a cancelled or lapsed policy, a loss before coverage starts, a future loss, and a claim with missing acreage/proof-of-loss documents.
- The 7-day adjuster hold is persisted on the policy (`adjusterHoldUntilDay`) and checked by `cropClaimReadiness` before settlement.
- At the year-end pass, `insuranceSettlementNight` consumes a `settledCropYears` set and marks `settledYear`/`settledCents` on each policy, so duplicate policies or repeated settlement scans cannot pay the same crop-year twice.

The state-backed evidence requirements match `lat.md/information-programs.md#Insurance`: a timely documented report is required, and caller-provided document claims cannot substitute for an acreage report and a proof-of-loss document.

## Gaps

1. **Crop-loss dedupe is field-based, not a persistent ledger key.** For crop loss the only "claim key" is the mutable `InsurancePolicy.claimYearIndex` plus the day-365 `settledYear`/`settledCropYears` scan. The explicit persistent claim keys in `programsState.funds` are for prevented planting (`preventedPlantingClaimKey`) and non-crop claims. If a duplicate policy of the same crop is created by a non-tool state path, the first policy consumes the settlement and the second gets an `INSURANCE_CROP_YEAR_ONCE` notice; the current single-policy gate prevents this through the tool, so this is a defense-in-depth gap rather than a currently exploitable duplicate payout.
2. **The deadline readout is only partially surfaced.** `rmaDeadlines` includes Dec 10, but the three-day notice window and adjuster hold are not in the structured pre-purchase status payload (see stage 1). A text-only agent must read tool descriptions to know the 72-hour rule.
3. **`rmaClaimTimeliness` treats Dec 10 as a loss-date cutoff, not a report-by cutoff.** The code rejects a loss discovered after Dec 10 but allows a Dec 10 loss to be reported on Dec 13 if it is within three days. That matches the implementation comment and is not a duplicate-payment bug, but the README/status wording should state which event the deadline binds.

## Live caller chain

`report_crop_loss` (`src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`) → `reportCropLossNotice` (`src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`) → `rmaClaimTimeliness` (`src/farmbench/engine/calibrated-finance.ts#rmaClaimTimeliness`) and `cropClaimReadiness` (`src/farmbench/engine/insurance-engine.ts#cropClaimReadiness`) → `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`).

## Status

- Evidence class: `source-verified`; duplicate and late-notice behavior is covered by the seed-1 probe in [verification.md](verification.md).
- Outcome: **Timely notice, one-claim-per-policy-year and single-settlement behavior work.**

