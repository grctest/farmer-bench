# Gate 02 — Reachable

Pass criteria: `availableToolsForState`, active-domain/opening-state prerequisites, phase
locks, capacity, inventory, cash, certifications and enabling tools let a correct agent
arrive without hidden state or caller-forged values.

| Requirement | Where enforced | Evidence |
|---|---|---|
| `hire_worker` visible only when external labor allowed | `laborToolEntries` `available: externalLaborAllowed` | source-verified |
| role must be one of operator/field/livestock/logistics/foreman | `hire_worker` handler | source-verified |
| wage must sit in the role band (field 1500–2600) | `hire_worker`: `WAGE_OUT_OF_BAND` | source-verified |
| market candidate skill is a ceiling | `hire_worker`: `marketSkillCeiling`, clamped | source-verified |
| hire cost paid from cash, else `INSUFFICIENT_FUNDS` + `borrow_operating_line` | `hire_worker` | source-verified |
| `assign_task` unlocks only after first hire | `available` predicate | source-verified |
| `soil_test` reachable from day 1 for a field (needs seed + cash $15/composite) | handler | source-verified |
| work-order binding needs `FIELD_WORK_MIN_SKILL = 0.5` | `operatorQualifiedForOperation` | source-verified |
| work-order binding needs the operation's specialty | `operatorQualifiedForOperation` | source-verified |
| delegation needs a foreman/owner manager | `delegateWorkOrder` `MANAGER_NOT_FOREMAN` | source-verified |

**Caveats found (see findings):**
- FW-04: a `field` hire with no specialty cannot bind any specialty-mapped crop work order
  (`plant`, `till`, `harvest`, `spray`, `fertilize`, `irrigate_run`, …). The prerequisite
  (`manage_workforce` + `specialty: 'machine_operator'`, minSkill 0.6) is not named by
  `hire_worker`.
- FW-05: `get_hire_market` can publish a `wageAskCents` above the field ceiling; copying it
  into `hire_worker.hourlyWageCents` is rejected.

Verdict: **pass with caveats** (source-verified).
