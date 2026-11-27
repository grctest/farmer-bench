# Stage 4 — Worst time to engage and gate consequences

**Stage verdict: Partially functional.** Effect-data settings are read from persisted state rather than caller labels, and poor skill / wet-grain / low-condition paths do produce ISSUE_FOUND reasons in the evaluator. But the handler accepts any work order regardless of completion status, so a check filed before the work runs can PASS using settings frozen at order creation; and the skill/condition/moisture inputs remain caller-chosen, so a deliberately bad job can be inspected with a fresh machine and a high-skill operator and pass. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Same single tool (source-verified). |
| Reachable | Pass | Rejections are specific and state-preserving (source-verified). |
| Executed | Pass | Evaluator runs the comparison branches (source-verified). |
| Effective | Fail | No status check on prior work; caller-chosen resources/readings (source-verified). |
| Observable+recoverable | Pass | `UNKNOWN_WORK_ORDER`, `VALIDATION_ERROR`, `WORK_ORDER_NOT_COMPLETE` absent; specific codes otherwise (source-verified). |
| Settled+durable | Partial | ISSUE costs post but credit is blocked and sticky (source-verified). |
| Repeatable+economical | Partial | Repeated ISSUE checks re-post costs (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| A prior work order must exist | source-verified | `src/farmbench/tools/registry/scheduler.ts:522-532` (`UNKNOWN_WORK_ORDER`) | Pass |
| Prior work order need not be complete | source-verified | `scheduler.ts:529` (`find` has no status filter); `src/farmbench/engine/scheduler/work-orders.ts:411-452` stores effectData at creation, `441` status `proposed` | Fail |
| Effect data read from state, not caller label | source-verified | `scheduler.ts:636`; `src/farmbench/engine/verification.ts:157-163` | Pass |
| Poor skill produces a finding | source-verified | `verification.ts:212-214`, `284-286`, `381-383` | Partial (input caller-chosen) |
| Wet grain produces `high_moisture_storage` | source-verified | `verification.ts:317-324` | Partial (input caller-chosen) |
| Low condition produces `worn_machine:N` | source-verified | `verification.ts:165-170` | Pass |
| Untrafficable ground is not a verification gate | source-verified | no trafficability read in `scheduler.ts:520-948` or `verification.ts:144-450` | Gap (documented as out-of-scope unless a check depends on it) |
| No backdating protection: check date is current clock | source-verified | `verification.ts:548-555` (yearIndex/day from `state.clock`) | Pass |
| Missing operations record is a priced finding | source-verified | `verification.ts:175-178`; `scheduler-verification.ts:22-74` | Partial (field-agnostic) |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` with `workOrderId` (aliases `work_order_id`, `id`, `orderId`) at `scheduler.ts:522-528`; no status or work-date argument in the exported schema (source-verified).
- **Registration / availability predicate.** As stage 1; the tool is callable in `M/A/E` regardless of work-order status (source-verified).
- **Handler.** `scheduler.ts:529` selects the prior order without checking `status`; `550-571` selects the check kind; `572-607` selects inspector resources; `633-659` evaluates; `753-900` applies ISSUE responses; `920-921` persists.
- **Engine mutation.** For a `proposed` order with valid `effectData`, the evaluator sees a complete-looking `plant_crop`/`spray_field`/`harvest_crop` effect and can return PASS; `verification.ts:181-444`. The verify order is created and completed unconditionally at `scheduler.ts:674-695`.
- **Scheduler/Night caller.** A proposed order that is never activated is not run by `runScheduler` (`src/farmbench/engine/scheduler/index.ts`); verification still succeeds because it reads frozen effect data. No Night caller.
- **Persisted state + invariants.** Invariants require operation/effect coupling (`invariants.ts:478-491`) and valid check kind (`invariants-foundation.ts:803`) but do not require `status === 'complete'` for a verified order. Verification record carries current-year/day (`verification.ts:548-555`).
- **Observation/alert.** ISSUE reasons and priced codes in result/notice (`scheduler.ts:904-947`); no code exists for `WORK_ORDER_NOT_COMPLETE` because no such check exists (source-verified).
- **Ledger/NAV settlement.** ISSUE paths post bounded costs (stage 2/10); a PASS on an incomplete order still mints the NAV credit if other gates are clean (`verification.ts:564-574`).
- **Exact source symbols.** `scheduler.ts#verify_field.invoke` (520), `#prior lookup` (529), `#evaluateVerificationCheck call` (633); `work-orders.ts#createWorkOrder` (378), `#effectData persistence` (452); `verification.ts#evaluateVerificationCheck` (144), `#recordVerificationOutcome` (543); `operations-log.ts#loggedActionsFor` (160); `scheduler-verification.ts#priceMissingRecord` (22).
- **Evidence class.** All **source-verified**. The "worst time" expectation is from the audit prompt, not a shipped doc; no **runtime-probed** evidence.

## Findings raised

- **FVI-04 (High)** — checking an incomplete work order can PASS.
- **FVI-03 (High)** — poor-skill work can be passed by naming a high-skill inspector.
- **FVI-02 (High)** — wet grain can be passed with a caller-supplied low moisture reading.
- **FVI-11 (Low)** — missing-record evidence is not scoped to the inspected field.
