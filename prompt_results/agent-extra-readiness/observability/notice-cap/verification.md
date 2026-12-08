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

## Enhancement pass

- **Re-verified (source-verified)**: `MAX_OBSERVED_NOTICES = 100` (`observe-views.ts:26`); actionable/passive split, pond priority and tail slice (`:3508-3542`); `byId` code-unit comparator (`observe-alerts.ts:3525-3535`); `noticeCount`/post-cap concatenation (`observe.ts:3255-3258`); cold-exposure notice construction (`:3151-3161`); no severity on `NoticeObservation` (`:1448-1460`); `actionableNotices` count (`observe-views.ts:4106`); `uniqueId`/`uniqueNoticeId`/`stableNoticeId` (`core/ids.ts:134-143,185-190,198-203`).
- **Corrected**: none. **Invalidated**: none. **New**: NEW-01 (`actionableNotices` is a pre-cap total with no retained count).
- **Could not be verified**: real-season notice burst frequency (>100 actionable), cross-emitter id collisions, and any 365-day effect. Runtime not re-probed.
- **Queries used**: reads of `engine/observe-views.ts:18-32,3490-3549,4090-4119`, `engine/observe.ts:3140-3161,3245-3264`, `core/ids.ts:125-209`, `engine/observe-alerts.ts:3520-3535`; `grep MAX_OBSERVED_NOTICES|noticesDropped|actionableNotices` over `engine/observe-views.ts`; `grep actionableNotices|noticesDropped` over `engine/observe.ts`; `grep byId` over `engine/observe-alerts.ts`.
- **Evidence-class summary**: source-verified for all re-checks and the new finding; 0 committed-artifact; 0 runtime-probed; runtime evidence remains absent.
- **Collision note**: the zero-padding option in NC-03 would change ids for every `uniqueId` consumer; the per-notice comparator is the non-regressing fix. NC-01/NC-02 touch only the notice slice.
