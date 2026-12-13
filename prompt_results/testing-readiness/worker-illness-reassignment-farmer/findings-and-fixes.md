# Findings and fixes

All findings are source-verified; none was re-probed at runtime.

---

## F1 - LOW: Illness reuses `OPERATOR_EXHAUSTED` and advertises `rest_worker`, which cannot cure it

**Where:** `src/farmbench/engine/delegation.ts` (`:715-721`),
`src/farmbench/tools/registry/labor.ts` (`:1195-1208`),
`src/farmbench/tools/registry/delegation.ts` (`:284`, `:311-322`).

**Why:** an ill hand is rejected with the fatigue code `OPERATOR_EXHAUSTED`
and `enablingTool: 'rest_worker'`, but `rest_worker` books approved time off
(`timeOffDays`) and does not clear `illness` - only the Night pass does. The
agent is told to take an action that cannot resolve the block.

**Fix:** register a distinct code (e.g. `WORKER_ILL`) in
`src/farmbench/tools/tool-codes.ts` and return it for
`worker.illness !== undefined`, with `enablingTool` omitted or pointing at a
read-only status tool; keep `OPERATOR_EXHAUSTED` + `rest_worker` for fatigue.

**Regression scenarios:**
- Positive: delegating/assigning to an ill hand returns the illness code with
  `reason: 'worker is ill'` and the order/state is unchanged.
- Negative: a merely fatigued hand still returns `OPERATOR_EXHAUSTED` with
  `enablingTool: 'rest_worker'`, and the owner path is unaffected.

---

## F2 - LOW: `delegateWorkOrder` ignores supervisor illness

**Where:** `src/farmbench/engine/delegation.ts#delegateWorkOrder`
(`:697-699`), compared with `assignReport` (`:197-202`) and `verifyTask`
(`:246-252`).

**Why:** `assign_report` and `verify_task` refuse an unavailable foreman
with `MANAGER_EXHAUSTED` via `supervisorAvailable`, but `delegate_work_order`
checks only `canSupervise`, so an ill foreman can still supervise a
delegation and approve its spend authority.

**Fix:** replace the `canSupervise(state, managerId)` check (or add after it)
with `supervisorAvailable(state, managerId)`, returning
`MANAGER_EXHAUSTED` (owner remains exempt by `supervisorAvailable`).

**Regression scenarios:**
- Positive: an ill foreman delegating returns `MANAGER_EXHAUSTED` and no
  order changes.
- Negative: a healthy foreman and the owner still delegate successfully.

---

## F3 - INFO: A bound order can remain assigned to an ill hand when no replacement exists

**Where:** `src/farmbench/engine/scheduler/index.ts` (`:1346-1392`).

**Why:** at dispatch the scheduler rebinds only when another qualified
operator is available; otherwise the order stays queued with its stale
`operatorId` and a `CAPACITY_SHORTFALL` notice. Nothing is lost or duplicated,
and recovery restores the hand, so this is reported for completeness rather
than as a defect.
