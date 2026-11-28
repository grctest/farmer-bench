# Stage 8 — Evidence and settlement

**Status: WORKS.** Truncation and sorting are observable and honest in a fixed-seed year.
*Evidence: runtime-probed + source-verified.*

Seed-1 burst probe (150 `MACHINE_BREAKDOWN` notices):
`{noticeCount:150, visible:100, noticesDropped:50, actionableNotices:150, sorted:true,
allVisibleHaveEnablingTool:true}`. Opening probe: `noticeCount:0`. The cap is applied
as a bounded actionable-first slice (`observe-views.ts:17,3031-3043`), id-sorted with
`compareCodeUnits`, and the count is the total (`observe.ts:2551-2554`). *runtime-probed.*

The mechanic is not cosmetic. Residual risks are severity-blind enabling-tool loss and
the two LOW clarity items, not dishonest counting or unstable ordering.
