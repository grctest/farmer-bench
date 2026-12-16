# Stage 7 — Profit

Question: does a fixed-seed year reward proper lay-up and punish neglect, or is storage
cosmetic?

## What works

- **source-verified** lay-up is not cosmetic: it prevents cold-soak condition loss, which moves resale NAV and the cost of later repairs. The 8,500c fee is real cash.
- **source-verified** the automatic Night pass means a fixed-seed run does pay for lay-up every freezing night, so the cost side is always present.

## Gaps

- **committed-artifact** the prompt notes a 1-day condition proxy lens; **source-verified**
  no lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  pairs "laid up" vs "exposed" machines. Whether the 8,500c buys more than it costs is not
  demonstrated.
- Because the Night pass is automatic, the agent cannot run a real neglect arm without
  disabling the seam; a counterfactual would need a state transform that removes `laidUp`.

## Fix

- Add `machine_laid_up` vs `machine_exposed` lenses with a multi-day freezing horizon and a
  NAV metric; publish condition, resale and fee deltas so the net is visible.
