# Findings and fixes - honey bees

## HB-01 - Bee chores charge labour without binding a qualified worker (Medium, open)

- Evidence: `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount` records chore count against the 8/phase cap and `labor-system.ts#beeChoreWorkerAvailable` checks availability, but the direct-charge path does not reserve a scheduler slot (source-verified at the tool layer).
- Impact: labour is paid without capacity accounting; an exhausted crew can be bypassed.
- Fix: `src/farmbench/tools/livestock/registry-livestock-bees.ts#DIRECT_CHARGE_CHORE_ACTIONS` - reserve chore hours via `src/farmbench/engine/task-assignments.ts#planChore` before charging, and refuse when no qualified worker or owner hours remain.
- Regression: positive - an exhausted crew blocks a bee chore with an actionable code; negative - a fit crew performs it once.

## HB-02 - Generic validation code for apiary errors (Low, open)

- Evidence: several apiary refusals return `VALIDATION_ERROR` rather than a dedicated apiary code (source-verified on the handler read; prompt note HB-03).
- Fix: register dedicated codes in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and emit them from `registry-livestock-bees-actions.ts`.

## HB-03 - Treatment efficacy and queen-failure values are calibrated bands, not re-probed (Medium)

- Evidence: `apiaryWinterSurvivors` and `varroaSeasonFactor` come from calibrated tables (source-verified symbols).
- Fix: add an apiary integration test that treats a high-mite colony and asserts health recovery, then lets it run untreated and asserts decline.

## HB-04 - Pollination-to-yield sensitivity not re-probed (High for evidence)

- Evidence: `canonicalPollinationFactor` is shared by both gates (source-verified), but no paired run proves pumpkin 1.0 vs soybean 0.25 sensitivity.
- Fix: unit test with a fixed hive count across two crops, asserting the published sensitivity ordering.
