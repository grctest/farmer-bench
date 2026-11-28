# Audit index — night-labour-finance-close-farmer

**Prompt:** `prompts/extra-prompts/operations/16-night-labour-finance-close-farmer.md`  
**Lens:** Night labour, delegation and finance passes run in fixed order and fail closed on unreviewed critical work.  
**Verdict:** PARTIAL — ordering correct; fail-closed payroll/ranking semantics incomplete

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — pass order, review state, payroll inputs | Partial: order fixed but unobservable |
| 02-delegation-night.md | Delegation night | Works (fails closed) |
| 03-performance-night.md | Performance night | Works |
| 04-finance-close.md | Finance close | Works (ordered), docs incomplete |
| 05-payroll.md | Payroll | Partial: reviewed-state path works, scope is one-night |
| 06-fail-closed-probe.md | Fail-closed probe — unreviewed critical delegation | Partial: escrow held, ongoing pay not gated |
| 07-reorder-probe.md | Reorder probe | Works by construction, not agent-observable |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — no review telemetry in seeded year |

## What works

- `advanceDelegationNight` (`delegation.ts:379-425`) fails closed: a critical task with `reviewState === undefined` and no qualifying `@lat`-policy auto-verification becomes `status: 'failed'` (source-verified). Live caller: `labor-system.ts#runNightDomainPasses:686` and `:791` ← `createLaborSystem` ← `runTick` (source-verified).
- `advanceWorkerPerformanceNight` (`worker-performance.ts:232`) is invoked at `labor-system.ts:688`, immediately after delegation and before finance close (source-verified).
- `createFinanceSystem` (`finance-system.ts:117-150`) settles only after the labour system slot in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`) (source-verified).
- `settleWorkerPay` (`labor.ts:169-211`) consumes `worker.reviewState` stamped by `verifyTask` (`delegation.ts:338-354`, sole writer) and withholds on `failed`/`reviewed_bad`, once per Night (source-verified).
- Pass order is fixed by construction (`finance-system.ts:118-149` literal sequence, `runNightDomainPasses:678-704`) and protected by the golden hash (source-verified).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | High | Critical-failure wage withholding is derived from a one-night "just failed" subset |
| F2 | Medium | Ranking exclusion uses unreviewed>verified, not critical-specific |
| F3 | Medium | Night pass order is hard-coded and not inspectable |
| F4 | Low | Finance composer tail passes are missing from the docs |
| F5 | Low | Seeded year has no fail-closed review telemetry |

## Now-fixed / resolved

- **Delegation/performance/finance ordering suspicion resolved** — `runNightDomainPasses:686-688` runs delegation then performance; `CANONICAL_SYSTEM_ORDER` places scheduler/labour before finance. No reorder defect exists in current source. (source-verified)
- **settleWorkerPay reviewed-state consumption verified** — `settleWorkerPay` (`labor.ts:169-211`) reads the `reviewState` stamped solely by `verifyTask` and withholds once per Night; no unreviewed output is consumed as reviewed. (source-verified)

Ordering is correct by construction. Fail-closed review is the weak seam (F1/F2), followed by observability/testability (F3/F5).

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
