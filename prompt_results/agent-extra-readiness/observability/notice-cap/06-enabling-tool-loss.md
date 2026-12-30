# 06 — Enabling-tool loss

## Scope

Check whether a dropped notice may be the one carrying an enabling tool, since notices have no severity field.

## Facts from source

- `NoticeObservation` (`src/farmbench/engine/observe.ts:2980`) carries only `id`, `code`, `message`, `day`, `yearIndex`, `phase`, `date`, `enablingTool` — **no severity**.
- `noticeSeverity(code)` (`src/farmbench/engine/observe-alerts.ts:5894`) exists and is applied to **alerts**, but the notice projection in `buildObservation` never copies a severity into `NoticeObservation`.
- Enabling tools are attached to notices (`noticeEnablingTool`, `src/farmbench/engine/observe-alerts.ts:5927`) and the observation splits actionable vs passive by `enablingTool !== undefined` (`src/farmbench/engine/observe-views.ts:7763`). Because most codes map in `NOTICE_TOOL_BY_CODE`, "actionable" is the common case (81 of 103 natural notices at day 23).
- When actionable notices exceed 100, `keptOther` keeps the last `100 - keptPriority.length` in emission order; the rest are dropped with no priority signal beyond the pond special case.

## Evidence

- `injected-state-probe` — 130 actionable notices → 30 dropped, all 30 mapped to enabling tools (e.g. `CROP_NOT_MATURE → advance_one_day`). A dropped notice can therefore be the one that tells the agent which tool to call.
- `injected-state-probe` — 10 pond notices were all protected by `priorityIds`, demonstrating that the only guard is a hard-coded pond special case.
- `runtime-probed` — at day 23 the natural run had 81 actionable and 22 passive notices; the 3 dropped were passive, so enabling-tool loss had not yet occurred naturally, but the ratio shows it is reachable within the season once actionable exceeds 100.

## What is missing for an AI agent

- There is no way for the agent to know which actionable memories/notices were dropped or what tools they carried. `noticesDropped`/`actionableNotices` give only counts, and only for the 100-cap, not for the 25-trim.
- Fix: add an explicit `severity` (or `priority`) to `NoticeState`/`NoticeObservation` and rank the cap (critical → actionable → passive, newest first), and mirror the drop summary (dropped ids / enabling tools) into the observation, not just counts.
