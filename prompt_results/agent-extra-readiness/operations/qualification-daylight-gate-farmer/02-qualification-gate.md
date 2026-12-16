# Stage 2 — Qualification gate

Question: does `operatorQualifiedForOperation` gate binding by skill and authority for the operation?

## What works

- **source-verified** `scheduler/index.ts#operatorQualifiedForOperation` (:275-360) checks:
  owner fatigue/CDL; worker employed; foreman assignment authority; `workerAvailable`
  (fatigue/injury/illness); daily shift cap; committed spray duty; `FIELD_WORK_MIN_SKILL`;
  the operation's specialty match (earned spray+WPS certs satisfy `spray_hand`); and the
  specialty's `minSkill` floor.
- **source-verified** live callers: dispatch candidate selection and active-order re-checks
  (`scheduler/index.ts:949,1289-1324`), resume (`:1822,1929`), observation views
  (`observe-views.ts:2095,4715,4731,5331`) and the activation gate
  (`registry-work-order-activation.ts:280-560` for certs/PPE/CDL).
- **committed-artifact** the prompt files for `information/` and `operations/` reference the same
  authority, and `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` documents it.

## Gaps

- The function returns a bare boolean, so callers and the agent cannot distinguish which rule failed.

## Fix

- Return `{ ok, reason }` (or expose an `operatorQualificationReport`) and use it in the refusal payloads.
