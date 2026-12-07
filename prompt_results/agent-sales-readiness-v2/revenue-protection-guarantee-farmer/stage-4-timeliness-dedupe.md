# Stage 4 - Timeliness and dedupe

Question: do `rmaClaimTimeliness` and the policy claim key allow exactly one earned
indemnity per year across a multi-day loss?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Timeliness | `reportCropLossNotice` | `rmaClaimTimeliness` + 72-hour window | `src/farmbench/engine/insurance-engine.ts:827` |
| Timeliness rule | helper | Dec 10 cutoff, then 72-hour notice | `src/farmbench/engine/calibrated-finance.ts:259` |
| Notice record | `report_crop_loss` | `claimNoticeMet`, `claimLossDay`, `claimReportedDay`, adjuster hold | `src/farmbench/engine/insurance-engine.ts:831` |
| First-loss binding | handler | a noticed loss day cannot be changed by a later report | `src/farmbench/tools/registry/insurance.ts:413` |
| One payment/year | `insuranceSettlementNight` | skips `settledYear === clock.yearIndex` | `src/farmbench/engine/finance/insurance-night.ts:149` |
| Readiness | `cropClaimReadiness` | notice, documents, adjuster hold, coverage | `src/farmbench/engine/insurance-engine.ts:864` |

## What works

- A late notice is recorded as late and blocks settlement (`late_notice`).
- A loss discovered after the Dec 10 cutoff is late even if reported within 72 hours.
- The policy carries `settledYear`, so only one indemnity posts per policy year even if the
  loss spans several days or the agent reports again.
- A later report cannot move the first noticed loss day.

## What is broken or missing

- The timeliness rule applies only to the crop-loss report; the prevented-planting path does not
  use it (covered by prompt 69).
- Document completeness is derived from filed acreage + proof-of-loss, but the proof-of-loss filing
  itself is not a separate tool surface here; an agent must know the program-document route.

## Fixes

- Publish the exact document route in the claim result (enabling tool for proof-of-loss filing).
- Add a regression: report a loss, wait past the adjuster hold, settle; a second report does not
  produce a second indemnity.
