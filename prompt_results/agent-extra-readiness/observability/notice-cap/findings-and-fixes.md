# Findings and fixes — notice-cap farmer

Severity: MEDIUM = enabling-tool notice can be lost on a live path; LOW = clarity/robustness.

## MEDIUM-1 — >100 actionable notices drop enabling-tool notices with no severity triage

`observe-views.ts#buildObservationTail:2983` keeps `actionableNotices.slice(-MAX_OBSERVED_NOTICES)` and `NoticeObservation` (`observe.ts:1247-1260`) has no severity field. Runtime probe (seed 1, synthetic): 150 `MACHINE_BREAKDOWN` notices (tool `repair_machine`) → `noticeCount:150`, 100 visible, 50 dropped; all 50 dropped carried an enabling tool. `noticeCount` is honest (total), so this is not an undercount — it is a tool-loss risk.

**Fix**: add a bounded `severity` to notice emitters and `NoticeObservation`, then sort actionable notices by severity (then `byId`) before the last-N slice. Keep `noticeCount` and `noticesDropped` unchanged.

## MEDIUM-2 — `MACHINE_GROUNDED` notice has no enabling tool

`machinery-system.ts:499-510` emits `MACHINE_GROUNDED` with text naming `repair_machine`, but `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:2208-2310` maps `MACHINE_BREAKDOWN → repair_machine` and omits `MACHINE_GROUNDED`. `noticeEnablingTool` (2310–2316) therefore classifies it as passive; runtime probe B confirmed no `enablingTool` on those notices.

**Fix**: add `MACHINE_GROUNDED: 'repair_machine'` to `NOTICE_TOOL_BY_CODE`; add a test asserting the observed notice has an enabling tool.

## LOW-1 — Unpadded duplicate suffixes make id-sort non-monotonic

`src/farmbench/core/ids.ts#uniqueId:134-143` suffixes duplicates `-2`, `-3`, …; `byId` uses code-unit comparison (`observe-alerts.ts:2358`), so `-10` sorts before `-2`. Deterministic, but visually out of sequence for a burst.

**Fix**: pad suffixes (e.g. `-002`), accepting a published-id change or gating it behind a schema version.

## LOW-2 — `actionableNotices` is a total count, not a visible count

`observe.ts:2451` emits `actionableNotices` whenever >0; the burst probe reported 150 with only 100 visible. `noticeCount`/`noticesDropped` remain exact.

**Fix**: add `visibleActionableNotices` (or alias `totalActionableNotices`) so the agent can distinguish the two without guessing.

## Non-findings (verified working)

- `MAX_OBSERVED_NOTICES = 100` is applied as a bounded slice; visible list never exceeds 100 — source-verified and probe-observed.
- The slice is id-sorted with `compareCodeUnits` (locale-independent) — probe-observed `sorted:true`.
- Actionable notices are prioritised over passive notices — source-verified and probe-observed.
- `noticeCount` reports `state.notices.length` (the total); no undercount — probe-observed.
- `uniqueNoticeId` prevents id collisions; state invariants enforce uniqueness — source-verified.
