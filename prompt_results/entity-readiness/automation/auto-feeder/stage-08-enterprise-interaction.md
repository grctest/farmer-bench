# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The draw is real and skips cleanly on missing inputs or power, but a feeder that cannot deliver does not raise a herd-level "unserved" alert.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no rule/asset -> no feeder effect; with a rule, only the advisory notice (`src/farmbench/engine/automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | power gate prevents execution; notice only (automation.ts:713-728) |
| Control Night, no feed | Pass | source-verified | `AUTOMATION_NO_FEED`, state unchanged (`src/farmbench/engine/automation-effects.ts:145-155`) |
| No wear on idle Night | Pass | source-verified | `didWork` false -> no `useAutomationAsset` (automation.ts:188-222) |
| Inventory delta | Pass | source-verified | delivered kg removed from lots (automation-effects.ts:114-142, 170) |
| Herd reserve delta | Pass | source-verified | `AUTO_FEED_KG_PER_HEAD * head * deliveryShare` added (161-163) |
| Downstream read consumes the delta | Pass | source-verified | `src/farmbench/engine/livestock-tick.ts:415,540,683-700` consumes `feedReserveKg`/`feedReserveValueCents` for growth/health and posts `feed`/`inventory`; NAV reads the reserve (`src/farmbench/engine/scoring.ts:806-813`) |
| Failed feeder is not silent | **Partial** | source-verified | `AUTOMATION_NO_FEED` has no `enablingTool` (automation-effects.ts:148-153); a herd with `head <= 0` returns silently (108-109); no herd-level starvation alert is raised by the feeder itself (the livestock tick still reports its own starvation) |

## Trace

Night: feeder tops the linked herd's reserve before the livestock system (tick order `scheduler` -> `livestock`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` 33-50). The herd then consumes the reserve the same Night; NAV counts the remaining reserve with the lots.

## Defect

**AF-L3 (Low).** Add `enablingTool` (e.g. `manage_livestock` or the input purchase tool) to `AUTOMATION_NO_FEED`, and emit a note when a linked herd has zero head instead of returning silently. Positive regression: no feed -> note names the tool. Negative: a fed herd still emits `AUTOMATION_FEED_DELIVERED`.
