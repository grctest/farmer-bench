# Stage 5: Recovery and NAV

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Recovery

A failed/blocked pass is visible and durable:
- burst: `applyBurstFromField` notice `PIPE_BURST_ACTIVE` with `enablingTool:
  repair_burst_pipe`, written once per order id (`water-rights.ts:1616-1631`);
- no/expired right: `NO_WATER_RIGHT`/`WATER_RIGHT_EXPIRED` notice with
  `enablingTool: buy_water_right`, and the order is failed (`:1639-1665`);
- capacity clamp: `IRRIGATION_CAPACITY_CLAMPED` notice (`:1686-1707`);
- over-application: `IRRIGATION_OVERAPPLICATION` (`:1872-1888`);
- over-allocation: `irrigation_allocation` violation recorded (`:1712-1719`);
- clogged pivot: `PIVOT_UNIFORMITY` (`:1854-1871`).

These notices are appended to `state.notices`, which persists across ticks and the year
boundary (notices are plain state). Re-running with the enabling tool clears the
condition at the source (repair, buy right). Verified from source; retry behaviour not
re-probed.

## NAV

Water rights are counted once in the score: `waterRightCapitalCents`
(`engine/scoring.ts:243`) sums `state.water.rights`, and it is included in the asset
total at `scoring.ts:610`/`:642` (`waterRights`). There is a single reduction over the
rights list, so a right is not double-counted there.

The pivot itself is a machine asset; its valuation lives in the machinery asset path,
not in `scoring.ts`'s water block. I did not re-trace the machinery valuation in this
audit (out of the water seam), so "pivot NAV counted once" is **not verified here** -
only the water-right side is source-verified. This is recorded honestly rather than
asserted.

## Stage verdict: **partially functional**
Recovery is supported and durable (source-verified). Water-right NAV is counted once
(source-verified). Pivot-asset NAV is not verified in this audit.
