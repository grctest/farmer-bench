# Stage 6 - Consequence

## What works (source-verified)

- A complaint files a notice and docks standing:
  `recordDriftComplaint` -> `recordDriftComplaintAtMagnitude` (magnitude clamped)
  -> `complaintStandingDelta`, with notice id
  `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` so a replay cannot double-file.
- Standing is consumed by `communityStandingMultiplier` (0.95-1.05 on market
  terms) and `communityTermsMultiplier` (0.001 per point from 50), so a drift
  complaint feeds back into future operations' prices.
- Responding to a complaint is a tool action and clears the notice from the
  response queue (`isComplaintNoticeCode`).
- A compliance violation path (`spray_*` violations) can also produce a drift
  complaint in the nightly sweep.

## Gaps for an agent

- The standing hit is 12 points by default with a category magnitude; the agent
  is not shown the expected delta before spraying (Low).
- Only six complaint kinds exist and there is no water-quality-specific drift
  kind beyond `runoff` (design fact).

## Verdict

**Functional and consequential**: complaints really mutate standing and terms.
