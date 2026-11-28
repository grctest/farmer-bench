# Findings and fixes — notice-cap farmer (current source)

Severity: MEDIUM = enabling-tool notice can be lost on a live path; LOW = clarity/robustness.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | MEDIUM | >100 actionable notices drop enabling-tool notices with no severity triage | source-verified + runtime-probed |
| 2 | MEDIUM | `MACHINE_GROUNDED` notice has no enabling tool | source-verified |
| 3 | LOW | Unpadded duplicate suffixes make id-sort non-monotonic | source-verified |
| 4 | LOW | `actionableNotices` is a total, not a visible count | source-verified + runtime-probed |

## MEDIUM-1 — Severity-blind truncation
`observe-views.ts#MAX_OBSERVED_NOTICES:17` and `buildObservationTail:3031-3043` keep the
last 100 by id; `NoticeObservation:1265-1277` has no severity field. Seed-1 burst: 150
actionable notices, 50 dropped, all dropped carrying `repair_machine`.
**Fix:** add bounded severity to emitters and the observation, sort by severity then
`byId` before the slice; keep counts unchanged.

## MEDIUM-2 — Grounded notice lacks enabling tool
`MACHINE_GROUNDED` emitted at `machinery-system.ts:510` but absent from
`NOTICE_TOOL_BY_CODE:2214-2315` (which has `MACHINE_BREAKDOWN` at 2230).
**Fix:** add `MACHINE_GROUNDED: 'repair_machine'` and assert it in a test.

## LOW-1 — Unpadded duplicate suffixes
`core/ids.ts#uniqueId:134-142` uses `-2`, `-10`; `byId` uses `compareCodeUnits`, so `-10`
sorts before `-2`. **Fix:** pad suffixes behind a schema version.

## LOW-2 — Ambiguous actionable count
`observe.ts:2454` emits `actionableNotices` as a total (150 in the burst vs 100 visible).
**Fix:** add `visibleActionableNotices`.

## Non-findings (verified working, not marked as gaps)
- Cap is exactly 100, applied as a bounded actionable-first slice — runtime-probed.
- Slice is id-sorted with a locale-independent comparator — runtime-probed `sorted:true`.
- `noticeCount` reports `state.notices.length` (the total); no undercount — runtime-probed.
- `uniqueNoticeId` prevents collisions; invariants enforce uniqueness — source-verified.
