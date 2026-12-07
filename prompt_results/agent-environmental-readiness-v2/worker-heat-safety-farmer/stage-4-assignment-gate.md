# Stage 4 - Assignment gate and incident booking

Question: does `evaluateWorkSafety` refuse uncertified assignments and does `recordSafetyIncident` book a real loss?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Certification gate implemented | Yes, per task | `src/farmbench/engine/safety.ts:71-116` | source-verified |
| Spray requires licensed applicator | Yes, label violation | `src/farmbench/engine/safety.ts:77-83` | source-verified |
| Pesticide handling requires WPS handler | Yes, regulatory block | `src/farmbench/engine/safety.ts:107-108` | source-verified |
| Spray activation enforces it | Yes, plus `sprayer_applicator` and the WPS gate | `src/farmbench/tools/registry-work-order-activation.ts:364-399` | source-verified |
| CDL haul gate enforced | Yes, in activation and scheduler | `src/farmbench/tools/registry-work-order-activation.ts:559`; `src/farmbench/engine/scheduler/index.ts:293,384` | source-verified |
| Equipment-training gate | Yes, on machinery actions | `src/farmbench/tools/registry/machinery.ts:851,1684`; `src/farmbench/engine/equipment-acquisition.ts:34-47` | source-verified |
| Incident books a real loss | Yes: `professional_fees` debit, cash/AP credit | `src/farmbench/engine/safety.ts:164-228` | source-verified |
| Loss defers to AP when cash is short | Yes | `src/farmbench/engine/safety.ts:172-204` | source-verified |
| Incident has live callers | Yes: denied bin entry and infrastructure events | `src/farmbench/engine/bin-entry.ts:219-224`; `src/farmbench/engine/infrastructure-assets.ts:2354,2910` | source-verified |
| Agent can call it directly | No (engine-internal), reached only through real actions | tool registry search | source-verified |

## Per-stage trace

- **Tool / schema:** `activate_work_order` (spray/haul), `bin_entry`, machinery actions.
- **Registration / availability:** `evaluateWorkSafety` is a shared engine gate (`src/farmbench/engine/safety.ts:71`).
- **Handler:** activation (`registry-work-order-activation.ts:364-399,559`), bin entry (`bin-entry.ts:181-234`).
- **Engine mutation:** incident count, ledger, notice (`safety.ts:205-227`).
- **Scheduler / Night caller:** scheduler applies the CDL gate when binding haul operators (`scheduler/index.ts:293,384`).
- **Persisted state / invariants:** `state.safety.incidents`, ledger, notices.
- **Observation / alert:** `SAFETY_INCIDENT` notice surfaced in `get_safety_status` (`observe.ts:1489-1497`).
- **Ledger / NAV:** `professional_fees` debit offset by cash and/or `accounts_payable` credit (`safety.ts:175-204`).
- **Source symbol:** `evaluateWorkSafety` (`safety.ts:71`), `recordSafetyIncident` (`safety.ts:164`).
- **Evidence class:** source-verified.

## What works

Certification gates are real and block the assignment before any chemical or machine slot is consumed. The spray gate is layered (applicator + WPS handler), the CDL gate is distance-aware, and equipment training is checked on machinery actions. `recordSafetyIncident` is a genuine double-entry posting with AP deferral, not a notice.

## What is broken or missing

1. **A denied bin entry books an incident cost.** `bin-entry.ts:219-224` calls `recordSafetyIncident` when the gate *refuses* entry, so the safe outcome (no entry) costs $50 and increments the incident counter; a successful safe entry costs nothing.
2. **Gate coverage is task-by-task.** `evaluateWorkSafety` is only wired to spray, pesticide handling, CDL haul and equipment actions; there is no generic "assign any task" gate, so other hazardous tasks can be assigned without a certification check.
3. **The incident counter and the injury counter are separate.** `recordSafetyIncident` updates `state.safety.incidents`; the Night roll updates `labour.injuries`. Nothing reconciles them (see stage 1).

## Fixes

- Do not book an incident for a denied entry; instead record a denial notice (or book the cost only on an actual exposure event).
- Route all hazardous task assignment through one `evaluateWorkSafety` call so certification checks cannot be forgotten per tool.
- Merge or cross-reference the two incident counters in the observation, and assert one total in an invariant.
