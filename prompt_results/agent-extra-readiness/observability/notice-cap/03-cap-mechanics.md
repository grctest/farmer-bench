# Stage 3 — Cap mechanics

**Status: WORKS (tool-loss risk).** The feed is an actionable-first last-100 slice.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES = 100` (line 17).
`buildObservationTail:3031-3043` splits notices into `actionable`/`passive`, keeps
`actionableNotices.slice(-100)` first, fills remaining room with the latest passive notices,
sorts by `byId`, and reports `noticesDropped = allNotices.length - notices.length`.
Seed-1 burst of 150 `MACHINE_BREAKDOWN` notices → `noticeCount:150`, visible 100,
`noticesDropped:50`, `actionableNotices:150`. *source-verified + runtime-probed.*

Risk: because the slice is last-by-id and notices have no severity, a late enabling-tool
notice can displace an earlier one; there is no triage. See stage 6.
