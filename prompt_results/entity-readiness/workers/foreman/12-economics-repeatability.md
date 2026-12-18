# Stage 12 — Economics, profit, invariants and repeatability

**Gates assessed:** Settled/durable, Repeatable/economical. **Result: Not verifiable (source-only).** Technical support and economic viability reported separately. Evidence class: **source-verified** for structural claims; **not probed** for runtime.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Wages priced from catalog bands once | `ROLE_WAGE_BAND.foreman='machinery'` (`labour-management.ts:133-139`), `hire_worker` band clamp (`labor.ts:442-486`), Night `settleWorkerPay` (`labor-system.ts:959-967`), sole cash debit `pay_payroll` (`labor-payroll.ts:16-223`) | source-verified |
| Payroll penalty + workers comp modeled | `payrollPenaltyCents` :770-783, `workersCompPremiumCents` :786-791, Night quote :1102-1127, comp claims :1017-1063 | source-verified |
| Morale-driven retention priced | `jobSatisfaction` :57-74, `resignationRisk` (`crew-morale.ts:13-16`), quit roll + `WORKER_QUIT` (`labor-system.ts:881-910`) | source-verified |
| Review telemetry affects rankability | `runner/rankability.ts#VERIFICATION_EXCLUSION_REASON = 'UNVERIFIED_DELEGATED_WORK'` :48, exclusion when reviewedBad>0 or unreviewed>verified :63-64 | source-verified |
| Wages enter NAV liability | `engine/scoring.ts:1541-1583` includes `labour.wagesPayableCents` | source-verified |
| State durable across tick/phase/year | `FarmState.labour`, `workerSeams`, `taskAssignments` in `state/types.ts`; `runTick` + `assertStateInvariants` after each tick; `assertOrgHierarchy` via `state/invariants-extra.ts:681`; no foreman-specific year reset found | source-verified (absence) |
| Guard paths fail safely | `FOREMAN_NOT_AUTHORISED`, blocked spray/harvest, `SPAN_EXCEEDED`, failed review, quit — all non-mutating on refusal (stage 10) | source-verified |
| Second season durability | seams persist in `FarmState`; no deletion path for `reviewThreshold`/`autoVerify`/`managerId` found | source-verified (absence) |
| Fixed-seed 365-day terminal state | **not executed** (no runtime probe authorized) | not verified |
| Honest economic comparison: delegated review vs owner-only | **not established** — no run; source only shows withheld-pay/review-telemetry mechanics, not a throughput delta | not verified |

## Complete trace

- **Public tool/action + schema:** full-season tool surface; `pay_payroll`, `set_autonomy_policy`, `verify_task`, `delegate_work_order`, `end_phase`/`end_day`.
- **Registration/availability:** phase locks enforced by `dispatcher.ts#invokeToolCore` :1178-1192; idempotency :944-1071; validation :1361-1381.
- **Handler:** per-stage handlers as traced in documents 01-11.
- **Engine mutation:** wages, seams, tasks, work orders; year rollover carries all forward.
- **Scheduler/Night caller:** `engine/tick.ts#runTick` :83-...; `createLaborSystem` Night :568-1185; `runNightDomainPasses` :520-559.
- **Persisted state/invariants:** `assertStateInvariants` (`state/invariants.ts:127+`) includes `assertDelegationState` :149.
- **Observation/alert:** `buildObservation` disclosures (stage 11).
- **Ledger/NAV:** `postLedgerEntry` (`engine/ledger.ts`); `scoreFarmRun` (`engine/scoring.ts`) with holding and forced-liquidation marks.
- **Exact source symbols:** `runTick`, `scoreFarmRun`, `postLedgerEntry`, `assertStateInvariants`, `assertOrgHierarchy`, `payrollPenaltyCents`, `workersCompPremiumCents`, `delegationQuality`.
- **Evidence class:** source-verified for structure; not runtime-probed.

## Assessment

**Technical support: partially functional and source-durable.** The foreman's wage, seam, task and hierarchy state survives ticks and phase boundaries under invariants; guard paths are safe. **Economic viability: not verifiable source-only.** Wages, late penalties, comp premium and rankability exposure are priced, but no fixed-seed 365-day run was executed, so delegated-review throughput versus owner-only review has no measured NAV effect, and one seed or the scripted reference cannot establish entity profitability. Required next probe (operator-authorized only): a fixed-seed 365-day run with a promoted foreman and one direct report, exercising policy grant, blocked spray, failed review, full span and quit, repeated for a second season to confirm state durability.
