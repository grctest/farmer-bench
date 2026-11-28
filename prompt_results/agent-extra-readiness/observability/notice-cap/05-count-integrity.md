# Stage 5 — Count integrity

**Status: WORKS.** The reported count is the honest total; no undercount.
*Evidence: source-verified + runtime-probed.*

`observe.ts#buildObservation:2551-2554` sets `noticeCount: state.notices.length` and attaches
`noticesDropped`/`actionableNotices` only when non-zero. `observe-views.ts:3043` computes
`noticesDropped` from the actual slice size. Seed-1 burst: `noticeCount:150` with 100
visible and `noticesDropped:50` — the count is the total, not the visible list.
The persona explicitly forbids claiming an undercount. (committed-artifact + runtime-probed.)

Caveat (LOW): `actionableNotices` is also a *total* (150) while only 100 are visible; the
name can be misread as a visible count. **Fix:** add `visibleActionableNotices`.
