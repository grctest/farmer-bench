# Findings and fixes — qualification and daylight gates

Verdict **READY-WITH-GAPS**: the gates are enforced on the live path, but two thresholds are
inconsistent and several refusals are opaque.

## F1 [Medium] Owner continuation check is weaker than the binding check

- **Where:** the active-order loop pauses an exhausted owner only at fatigue >= 90 (`src/farmbench/engine/scheduler/index.ts:860-905`), while binding uses `OPERATOR_EXHAUSTED` at fatigue >= 90 **or** `ownerWellbeingScore < 30` (`src/farmbench/tools/registry-work-order-activation.ts:280-310`; `operatorQualifiedForOperation` at scheduler/index.ts:282-283).
- **Why:** a stressed, sleep-deprived owner can keep working an order that a fresh binding would refuse.
- **Fix:** use `ownerWellbeingScore` in the active-loop check.
- **Evidence:** source-verified.

## F2 [Medium] Resume decision is fed `operatorAvailable: true`

- **Where:** `scheduler/index.ts:1849`, though `operatorId` was resolved at :1803-1816.
- **Why:** the NO_OPERATOR hold in `autoResumeDecision` can never fire on this pass; the decision record lies about its input even when the later check saves it.
- **Fix:** pass `operatorId !== undefined`.
- **Evidence:** source-verified.

## F3 [Low] Qualification returns a bare boolean

- **Where:** `scheduler/index.ts#operatorQualifiedForOperation` (:275-360).
- **Why:** neither the agent nor the refusal payload learns which requirement failed.
- **Fix:** return `{ ok, reason }` and surface `reason`.
- **Evidence:** source-verified.

## F4 [Low] Two qualification authorities can drift

- **Where:** `operatorQualifiedForOperation` vs the inline checks in `registry-work-order-activation.ts:280-560`.
- **Fix:** call one shared helper from both.
- **Evidence:** source-verified.

## F5 [Low] Capacity report at Night shows crew hours but no daylight block

- **Where:** `tools/registry/scheduler.ts#get_action_capacity`; `capacity.ts:483-500` sets `fieldHours = 0` at Night without lights.
- **Why:** the agent sees positive crew hours when nothing can be bound.
- **Fix:** publish `daylightHours`, `fieldHours`, `nightLights` and a `bindingAllowed` flag.
- **Evidence:** source-verified.

## F6 [Low] Queue skips are silent

- **Where:** `scheduler/index.ts:1247-1260` (`selectNextQueuedOrder` then `continue` on ineligible field).
- **Fix:** emit a bounded skip notice with the reason.
- **Evidence:** source-verified.

## Verified working

- **source-verified** skill, specialty, certifications, shift caps and fatigue gate both booking and dispatch (`scheduler/index.ts:275-360,949,1289-1324`; activation.ts:280-560).
- **source-verified** daylight gates queued binding and progress through `fieldHours` (`scheduler/index.ts:1215,845-848`; `capacity.ts:483-500`).
- **source-verified** an exhausted bound operator pauses with zero progress (`scheduler/index.ts:860-905`).
- **committed-artifact** queue-selection behavior is tested (`tests/unit/engine/queue-discipline.test.ts:187-188`).
