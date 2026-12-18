# Stage 3 — Executed

**Verdict: Pass.** Seed `farmbench-audit-sprayhand-01`, `standard`, 365-day horizon. Evidence: source-verified.

## Evidence matrix

| Requirement | Source symbol | Evidence |
|---|---|---|
| Dispatcher validation + normalization before handler | `runner/dispatcher.ts#invokeToolCore` guard chain; `#normalizeToolArgKeys` applied immediately before invoke (doc `tools.md#Dispatcher sessions`); `runner/tool-validation.ts#validateToolArgs` enforces closed schema | source-verified |
| Idempotency | `dispatcher.ts#idempotencyKey` (922+), content hash of tool name/args/phase/round + optional `callId`; `session.idempotency` map (290) | source-verified |
| Synchronous mutation, independent batch calls | `dispatcher.ts#invokeBatch` (1766+) applies calls in order, no batch rollback; certification exams isolated (1785–1798) | source-verified |
| Work orders bind qualified resources or queue with activation path | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` + `createOperationWorkOrder`; refusal emits `workOrderId`, `workOrderStatus`, `enablingTool: activate_work_order` (doc `tool-domains#Work-order tools`) | source-verified |
| Certification gate re-checked at bind and every tick | `scheduler/index.ts#operatorQualifiedForOperation` called at 941, 1283, 1296, 1318, 1358, 1368, 1807, 1909, 1919, 2256 | source-verified |
| Scheduler and Night actually run | `tick.ts#runTick` (83–120) orders 16 systems including `scheduler`, `agronomy`, `labor`, `finance`, `scoring`, `observation`; Night invariant hub (`assertStateInvariants`) | source-verified |
| Application settlement handler reachable from scheduler completion | `crop-operations.ts#applySprayWorkOrder` (≈880–1300) called by work-order completion path; drift complaint call site at 1251 | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce`, `train_worker`, `spray_field`, `activate_work_order`, `buy_ppe`, `manage_sprayer`.
- **Registration / availability predicate:** as in 01/02.
- **Handler:** `workforce.ts#attemptCertification` → ledger + worker mutation; `registry-work-orders.ts#createSprayWorkOrder` → inventory reservation + label checks + `createOperationWorkOrder` + `maybeActivateCropWorkOrder(requireRunnable:true)`; activation handler re-checks specialty, PPE, wind/drift.
- **Engine mutation:** `createSprayWorkOrder` lines 2153–2180 reserve inventory and `QUEUED` on shortage with `enablingTool: order_input`; lines 2204–2252 derive legal context and refuse `LABEL_VIOLATION` blocks; lines 2273–2303 stamp effect data and bind machine/operator.
- **Scheduler/Night caller:** `scheduler/index.ts#runScheduler`/`#createSchedulerSystem` dispatch; `crop-operations.ts#applySprayWorkOrder` applies completion; `labor-system.ts#createLaborSystem` + `runNightDomainPasses` advance rest and duties at Night.
- **Persisted state / invariants:** work orders, worker seams, `field.sprayRateByProduct`, `field.rei`, `field.plantBack*`, `extendedSystems.sprayerHygiene`; validated in `state/invariants.ts` via `assertSprayerHygieneState`, `assertStandingDutiesState` (155–156) and the full hub.
- **Observation/alert:** `observe.ts#buildObservation` publishes work-order alerts, notices, deadlines and previous-turn results; proposed orders surface as `work_order` alerts naming `activate_work_order`.
- **Ledger/NAV settlement:** exam fee, chemistry reservation, payroll and compliance postings all through `ledger.ts#postLedgerEntry` with once-keys where applicable.
- **Rejection handling:** specific codes (`VALIDATION_ERROR`, `CERT_RETRY_COOLDOWN`, `LABEL_VIOLATION`, `PPE_REQUIRED`, `QUEUED`, `EXPIRED_STOCK`, `UNCLEANED_CHANGEOVER`, `SPRAYER_SETUP_OUT_OF_BOUNDS`) with non-destructive state and enabling tools.

No open finding at this stage. The caller-buffer exploit (SPRAY-01) is classified as an **Effective**-stage defect: the handler routes correctly and validation passes, but a persisted compliance gate is consumed from a caller value.
