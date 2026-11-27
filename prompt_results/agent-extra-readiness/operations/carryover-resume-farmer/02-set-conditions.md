# 02 — Set conditions

## Question
Does `setResumeConditions` record conditions the agent can later inspect?

## Documented intent
Docs: a closed set of gates is attached to a paused order; unknown keys rejected.

## Source-verified trace
`carry-over.ts#setResumeConditions`:123-128 → `parseResumeConditions`:94-120 validates the six keys; live caller `tools/registry/scheduler.ts#set_resume_conditions`:1130-1168 stamps `{...order, resumeConditions}` into `state.workOrders`.

## Runtime probe
Not probed at dispatcher level (requires an existing paused order).

## Verdict
**WORKS** — persists into work-order state via a live tool. **Doc gap (Low):** `scheduler.md`:53 lists five gates and omits `lightning_clear`, which code accepts (`carry-over.ts`:71,90,181-186).

## Finding and fix
Add `lightning_clear` to the documented closed set.

**Fix:** Low
