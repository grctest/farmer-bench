# Stage 3 — Mixed-field notice

## Question

Does a mixed-field operation surface any skipped zone as a visible notice?

## Intended contract (docs)

`zone-fanout.ts:1-7` states the design: whole-field verbs on heterogeneous fields "BOOK and fan out per zone — never refused", and `MIXED_FIELD_USE_ZONE_TOOL` is "a notice on the booked order with per-zone outcome lines head-lining skips". `lat.md/engine-support.md#Zones and spatial readers` repeats that skipped zones get a notice.

## What works

- `mixedFieldNotice('F-001','plant', lines)` with one skipped zone returns `{code:'MIXED_FIELD_USE_ZONE_TOOL', message:'skipped Z-02(PLANT_BACK_BLOCKED); plant fanned out per zone on heterogeneous field F-001'}` — the skip and its code are head-lined (probe2-main `stage3_noticeWithSkip`). With all zones ok the message omits "skipped" (`stage3_noticeAllOk`).
- `headlineSkips` sorts failing lines first (`zone-fanout.ts:118-124`), and both plant and harvest apply it before formatting (`registry-work-order-planting.ts:1014`, `registry-work-order-harvest.ts:322`).
- The notice is actually emitted by the live plant and harvest handlers: `registry-work-order-planting.ts:1139-1153` and `registry-work-order-harvest.ts:370-383` guard on `scope.mode === 'whole' && hetero`. A real `invokeTool('plant_field', …)` on an already-planted heterogeneous field returned `data.notices = [{code:'MIXED_FIELD_USE_ZONE_TOOL', message:'skipped Z-01(ZONE_OCCUPIED), Z-02(ZONE_OCCUPIED), Z-03(ZONE_OCCUPIED); …'}]` (probe2-main `stage8_noticeInToolData`).

## What is broken or missing for an AI agent

- **The skipped-zone notice is transient.** It is placed in the tool result's `data.notices` only. The `--seed 1` probe shows `state.notices` filtered for `MIXED_FIELD|zone` is `[]`, `buildObservation().notices` filtered the same is `[]`, and total state notices is 0 after the call (probe2-main `stage8_noticeInState`, `stage8_noticeInObservation`, `stage8_stateNoticeCount`). The dispatcher returns `result.data` to the caller (`dispatcher.ts:1390`) without converting `data.notices` into `NoticeState` rows. An agent that does not read the exact tool response loses the skipped-zone information; it never appears in a later observation.
- **The notice is suppressed for the only dispatchable multi-zone scope.** `scope:'all'` is rejected by the closed schema (stage 2), while `zones:[…]` sets `scope.mode === 'zoned'`, so the `scope.mode === 'whole'` guard at `registry-work-order-planting.ts:1142` / `registry-work-order-harvest.ts:373` is false. The working multi-zone call in probe4-e2e-plant produced **no** mixed-field notice even though the field was heterogeneous (three different `yieldPotentialPct` values).

## Fix

1. Emit a real notice through the existing state path instead of a tool-result literal: in `registry-work-order-planting.ts:1141-1153` and `registry-work-order-harvest.ts:372-383`, append a `NoticeState` with a `uniqueNoticeId` (`src/farmbench/core/ids.ts#uniqueNoticeId`) to `state.notices` (or push an `emit` effect), then include it in `data.notices` for the immediate response.
2. Drop the `scope.mode === 'whole'` guard (or accept `scope:'all'` per stage 2) so an explicit per-zone plan that skips zones also surfaces the notice.
3. Add a `mixedFieldNotices` view to `buildObservation` so a text-only agent can re-read skips on the next round.

## Evidence citations

`src/farmbench/engine/zone-fanout.ts#mixedFieldNotice:101-115`, `#headlineSkips:118-124`; live callers `src/farmbench/tools/registry-work-order-planting.ts:1139-1153`, `src/farmbench/tools/registry-work-order-harvest.ts:370-383`; dispatcher pass-through `src/farmbench/runner/dispatcher.ts:1390`; `--seed 1` probe fields `stage3_noticeWithSkip`, `stage8_noticeInToolData`, `stage8_noticeInState`, `stage8_noticeInObservation`, `stage8_stateNoticeCount`.
