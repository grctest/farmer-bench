# Verification

## What was verified

- `MAX_OBSERVED_NOTICES = 100` (`observe-views.ts:26`).
- The slice is actionable-first, then passive, not a plain last-100 (`observe-views.ts:3508-3541`).
- Retained notices are sorted by id (`observe-views.ts:3541`).
- `noticeCount` is the total persisted notices (`observe.ts:3255`); `noticesDropped` is exposed (`3257`).
- `NoticeObservation` has no severity field (`observe.ts:1448-1460`).
- Cold-exposure notices are concatenated after the cap (`observe.ts:3256`).
- `uniqueNoticeId` suffixes via `uniqueId` from `-2` with no padding (`ids.ts:134-143,198-203`).

## What was not verified

- No 365-day run or `--seed 1` dispatcher probe; runtime **not re-probed**.
- Whether a real season produces more than 100 actionable notices.
- Cross-emitter id collisions when independently built notice lists are merged.

## rg queries used

- `MAX_OBSERVED_NOTICES|noticesDropped|actionableNotices` in `src/farmbench/engine/observe-views.ts`
- `MAX_OBSERVED_NOTICES|noticeCount|notices` in `src/farmbench/engine/observe.ts`
- `uniqueNoticeId` in `src/farmbench`
- `input_order|input_delivery|fuel_delivery` in `src/farmbench`

## Evidence summary

Cap, sort and count behaviour is source-verified. Three findings: one Medium (no severity-based retention) and two Low (post-cap append; lexicographic suffix order). No runtime evidence.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days. Runtime not re-probed.
