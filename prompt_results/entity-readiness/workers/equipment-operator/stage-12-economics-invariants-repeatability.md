# Stage 12 — Economics, profit, invariants and repeatability

**Stage verdict: Not verifiable.** Source-only audit: no fixed-seed 365-day dispatcher probe, no second-season replay and no operator-isolated profit measurement were authorized or performed. Source analysis does establish concrete economic/invariant defects; it cannot establish runtime success.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| 365-day / 1460-tick horizon and four phases | `core/calendar.ts#TICKS_PER_CROP_YEAR`; `clock.ts#PHASE_WINDOWS`; `simulation.md:7-11` | source-verified + committed-artifact | Repeatable frame |
| Wages accrue at band rate and 1.5× overtime, settle once | `labor.ts#updateWorkerDay:82`, `#settleWorkerPay:125`; `labor-system.ts:736-740,865-869` | source-verified | Settled pass (overtime inert EO-05) |
| Payroll penalty and workers comp post to ledger | `finance/payroll-night.ts#payrollPenaltyNight:19`; `labor-system.ts:920-964` | source-verified | Settled pass |
| Unpaid wages excluded from NAV liabilities | `scoring.ts#outstandingObligationsCents:1014-1029`, `#navCore:506-532` | source-verified | EO-02 |
| Operator-specific economic viability from reference | root `README.md:3-7`, `CHANGELOG.md:3-10` — scripted driver is not operator-isolated, seed 1 unprofitable | committed-artifact | Not verifiable |
| Guard paths fail safely in source | `registry-work-order-activation.ts:100-310`; `delegation.ts:443-487` | source-verified | Guard pass (except EO-03/04) |
| Second-season persistence of certs/skill/fatigue/performance | `WorkerState`/`workerSeams` persisted in state and carried across `runTick`; no replay executed | source-verified / not re-probed | Runtime not re-probed |

## Full end-to-end trace

**Public tool / action + exact schema.** Season paths use the full tool surface: `hire_worker`, `manage_workforce(certify/specialty)`, `train_worker`, `activate_work_order`, `pay_payroll`, `assign_task`, `verify_task`, `get_observation`, `end_phase`/`end_day`/`advance_one_day`. Schemas generated/exported by `registry.ts#TOOL_REGISTRY:380`, `#exportToolSchemas:586`.

**Registration / availability predicate.** Every operator tool appears exactly once; duplicate names throw at `registry.ts:432-441`; placeholder names are hidden from providers (`registry.ts:519-522,564-569`). Phase gating via `toolsForPhase`/`availableToolsForState` (`registry.ts:452-517`).

**Handler.** Dispatcher enforces round budgets, bankruptcy, phase, prerequisites, failure lockout, schema validation, idempotency and result-code validity before `tool.invoke` (`dispatcher.ts#invokeToolCore:881-1528`). Handlers mutate state transactionally; `invokeBatch` rolls back (`dispatcher.ts:1590-1644`).

**Engine mutation.** Per tick: scheduler progression → crop/inventory effects → machinery wear/fuel → labor fatigue/pay/injury → finance settlement → scoring/observation (`tick.ts#CANONICAL_SYSTEM_ORDER:26-43`). Operator wage bills accumulate in `labour.wagesPayableCents`; `pay_payroll` debits `labor` and credits `cash` once per paid amount.

**Scheduler / Night caller.** Night runs `createFinanceSystem` with fixed subsystem order (payroll penalty sixth); labor Night runs `runNightDomainPasses`; `assertStateInvariants` runs at every tick and snapshot read (`tick.ts:102-104`, `remediation-state.md:13-15`).

**Persisted state + invariants.** Ledger balance equals `finance.cashCents` (`invariants.ts` hub), unique ids across twelve collections plus bound machine/operator (`invariants.ts:789-844`), bounded worker seams (`invariants-foundation.ts:386-442`). No invariant validates WorkerState wage/shift/skill/fatigue (EO-11); unpaid wages are not an obligations line (EO-02).

**Observation / alert.** Cash-flow/14-day payable wall, payroll notices, review backlog, work-order gate truth and opportunities are published (`observe.ts`, `observe-views.ts`); `payAccruedCents` misreport (EO-07) and missing operator readouts (EO-12).

**Ledger / NAV settlement.** `scoreFarmRun` computes holding and liquidation bases and subtracts `outstandingObligationsCents` (`scoring.ts:498-532,635-641,855-919`). Wages payable, overtime and comp claims are real cash/ledger movements; only the unpaid-wage liability is omitted (EO-02). Reference profitability flags are checked bidirectionally against recomputed profit by `scripts/check-reference-year.ts` (committed-artifact, `remediation-state.md:29-33`), but that is not operator profitability evidence and was not re-run.

**Exact source symbols.** `tick.ts#runTick:80`, `#CANONICAL_SYSTEM_ORDER:26`; `dispatcher.ts#invokeToolCore:881`, `#invokeBatch:1553`; `labor.ts#WorkerState:19`, `#settleWorkerPay:125`; `finance/payroll-night.ts#payrollPenaltyNight:19`; `scoring.ts#scoreFarmRun`, `#outstandingObligationsCents:1015`; `invariants.ts#assertUniqueIds:789`.

**Evidence class:** source-verified for all code claims; committed-artifact for README/CHANGELOG/lat figures; nothing runtime-probed.

## What a future authorized probe must establish

1. Fixed seed (record actual value), `standard` ruleset, `standard` opening, 365-day horizon; one operator hired at skill 1, wage 2000¢, shift 8, no certs.
2. Positive: spray/haul/plant work orders bind after certify/CDL, settle crop/inventory effects, and wages post once via `pay_payroll`.
3. Negative: under-skill haul, uncertified spray, exhausted operator and over-cap hours each reject with the documented code, no cash movement, and a usable recovery tool is offered.
4. Second season: certs, skill, fatigue, performance and `wagesPayableCents` persist; no harness faults; NAV reconciles with unpaid wages included.

## Findings raised

EO-01 (High), EO-02 (High), EO-05 (Medium), EO-11 (Low). See `findings-and-fixes.md`.
