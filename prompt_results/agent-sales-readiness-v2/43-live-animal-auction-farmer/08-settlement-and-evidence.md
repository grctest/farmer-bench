# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A sold auction posts cash and removes herd head/book value in the same call (`registry-livestock-depth.ts:433-500`), so cash and NAV (herd down, cash up) move in-season.
- **source-verified** The settlement breakdown (commission, shrink, yardage, spread) is published so the fees are auditable.
- **committed-artifact** `lat.md/livestock.md#Dairy and processing` and `lat.md/livestock-systems.md#Movement, processing, and reportables` document the ring bid spread, commission and yardage.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the reserve-met/failed comparison is inferred from code.
- **source-verified** Buyer standing is untouched (synthetic bidder ids), so the "standing" leg of the value flow is absent.
- **source-verified** The reserve-failed path moves nothing, so the unsold-loss mechanic is not implemented.

Verdict: the sold path is real; the unsold path is a no-op.
