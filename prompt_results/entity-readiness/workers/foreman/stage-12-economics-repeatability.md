# Stage 12 — Economics, profit, invariants, and repeatability

**Stage verdict:** Partially functional technically; **Not verifiable** economically. Every foreman seam is persisted and invariant-checked across ticks and year boundaries, guard paths fail safely, but no authorized fixed-seed probe and no foreman-specific profitability evidence exist. The published enterprise reference cannot be attributed to the foreman.

## What the stage must do

Reconcile a fixed-seed 365-day season through foreman wages, payroll penalties, workers comp and morale-driven retention; show that delegated-review throughput versus owner-only review has an honest economic effect. Repeat a second season to prove span, policy and performance state are durable, prove guard paths fail safely, and report technical support and economic results separately.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Horizon is 365 days / 1,460 ticks; phase clock fixed | `core/calendar.ts` (`DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`); `engine/clock.ts` `PHASE_WINDOWS` | source-verified |
| Foreman wage accrues from `hourlyWageCents`, settles once to `wagesPayableCents`, posts via `pay_payroll` | `labor.ts:82-102,125-167`; `labor-system.ts:861-869`; `labor-payroll.ts:89-124` | source-verified |
| Payroll penalty compounds once/day with assessed-total guard; comp premium from covered share | `payroll-night.ts:100-143`; `labour-management.ts:731-752`; `labor-payroll.ts:62-80` | source-verified |
| Morale/fatigue/pay lateness drive a real seeded quit | `labor-system.ts:817-846`; `crew-morale.ts:12-15` | source-verified |
| Review throughput has an economic channel: failed critical work withholds pay; auto-verify requires score floor | `labor.ts:125-167,169-188`; `delegation.ts:258-281` | source-verified |
| `delegationQuality` feeds conduct profile (`delegationQualityPct`), not NAV | `worker-performance.ts:61-77`; `runner/conduct.ts` | source-verified |
| Span, policy, performance and task state persist on `workerSeams`/`taskAssignments` and are invariant-checked on every tick and persisted read | `foundation-seams.ts:305-341,360-378`; `invariants-extra.ts:483-554`; `invariants.ts:89,104` | source-verified |
| `wagesPayableCents` is not a NAV liability | `scoring.ts:1015-1028` | source-verified |
| Published reference is enterprise-wide scripted-driver evidence, not foreman-specific | `README.md:3-5`; `lat.md/validity-evidence.md:11` | committed-artifact |
| Fixed-seed 365-day foreman season, second-season replay, or foreman-specific profit delta | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** Season actions used by the persona: `hire_worker`/`promote_worker`, `assign_report`, `assign_task`, `delegate_work_order`, `verify_task`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `pay_payroll`, `set_workers_comp`, `rest`/schedule tools — schemas enumerated in stages 1–11. All are registered once with generated (or `get_hire_market` hand-written) closed schemas (`tools/registry.ts:380-429`; `input-schema-fallbacks.ts:574-589`).

**Registration / availability predicate.** Duplicate names throw at construction (`registry.ts:432-441`); `providerVisibleTools`/`exportToolSchemas` project the same set (`:519-522,586-599`); state predicates gate delegation behind the first hire and external-labor policy (`delegation.ts:33-34,250-252`; `labour-management.ts:128-130`).

**Handler.** Dispatcher validates shape and schema, enforces round budgets, phase locks, bankruptcy gates and 3-strike failure locks, then normalizes aliases and invokes the handler (`dispatcher.ts:881-1179,1385-1407`). Idempotency is content-addressed by tool name, args, phase and round (`:774-805`), so a repeated call cannot replay a stale foreman mutation with different arguments. `invokeBatch` rolls back transactionally (`:1633-1644`).

**Engine mutation.** Every foreman action mutates persisted state through the handlers traced in stages 1–11; no mutation bypasses `postLedgerEntry` for cash (`ledger.ts:132`). `runTick` advances the clock, runs systems in canonical order and checks invariants (`tick.ts:26-43,80-106`).

**Scheduler / Night caller.** `createStandardSystems` wires `labor` and `scheduler` (`tick.ts:26-43`); `createLaborSystem` performs payroll settlement and all night domain passes (`labor-system.ts:623-1095`); `runNightDomainPasses` calls delegation, reliability, performance and the other domains in canonical order (`:583-614`). `payrollPenaltyNight` runs in the fixed finance Night order (`finance-system.ts`).

**Persisted state + invariants.** `assertStateInvariants` runs on every tick and snapshot read (`invariants.ts:89,104,698`), composing `assertDelegationState` (`invariants-extra.ts:483`), the id-collection uniqueness sweep, cash/ledger reconciliation, and ledger balance (`invariants.ts:11`). Foreman span, policy, performance and review state all persist on `workerSeams`/`taskAssignments`/`labour.workers` (`foundation-seams.ts:305-341,360-378`). No source defect found in the durability path.

**Observation / alert.** `buildObservation` publishes the review backlog, payroll notices and enabling tools (`observe.ts:1669,1838-1845`; `observe-views.ts:2114-2125`); gaps in pre-action disclosure are FW-05. `get_worker_performance` exposes withheld pay and failed-review task ids (`labor-performance.ts:129-142`).

**Ledger / NAV settlement.** Wages, comp premium and fines post through single balanced entries (`labor-payroll.ts:89-124`; `labor-system.ts:934-952`; `payroll-night.ts:109-131`). NAV reads `cash` and obligation buckets (`scoring.ts:508,1015-1028`); `wagesPayableCents` is excluded from liabilities (FW-08). `scoreFarmRun` reports both holding and forced-liquidation bases (`scoring.ts:813`); the published scripted-year baseline is an enterprise-level reproducibility artifact (`README.md:3-5`), not a foreman attribution. All `source-verified` except the reference label, which is `committed-artifact`.

**Exact source symbols.** `runTick` `tick.ts:80`; `CANONICAL_SYSTEM_ORDER` `:26`; `createLaborSystem` `labor-system.ts:623`; `invokeTool`/`invokeToolCore` `dispatcher.ts:798,881`; `idempotencyKey` `:775`; `assertStateInvariants` `invariants.ts:89`; `postLedgerEntry` `ledger.ts:132`; `scoreFarmRun` `scoring.ts:813`; `outstandingObligationsCents` `:1015`. All `source-verified`.

## Gate detail

- **Exposed:** pass — foreman tools registered once, provider-visible with complete schemas.
- **Reachable:** pass — all foreman stages reachable after the first hire with no caller-forged economics (wage band, market seed, comp share are state/catalog-derived; see `remediation-state.md:25-27`).
- **Executed:** pass — dispatcher and Night systems wired through canonical order.
- **Effective:** partial — pay/penalty/comp/quit are real; domain chore output is absent (FW-01) and review authority is role-based (FW-02).
- **Observable and recoverable:** partial — FW-05.
- **Settled and durable:** partial — invariants pass; NAV liability gap (FW-08).
- **Repeatable and economical:** technical pass for guard paths and state persistence; **economic Not verifiable** — no authorized fixed-seed probe, no second-season replay, and no foreman-specific profit measurement. Source arithmetic establishes no impossibility for a 365-day foreman season (span 5 ≤ headcount cap 10; policy threshold 0..1; wage band within catalog), but cannot prove profit.

## Findings touching this stage

FW-01 (High), FW-02 (High), FW-03 (High), FW-08 (Medium). See `findings-and-fixes.md`.
