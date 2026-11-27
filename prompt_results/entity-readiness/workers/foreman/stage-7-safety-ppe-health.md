# Stage 7 — Safety, PPE, and health

**Stage verdict:** Fully functional on technical reachability (source-verified). Economic/runtime outcomes are **Not verifiable** (no probe).

## What the stage must do

`rollInjury` must be able to injure the foreman and `workerAvailable` must gate an injured foreman out. PPE/cert requirements for machine-adjacent allowed tasks must be enforced, fatigue must interact with injury risk, and an injured foreman's delegated work must stay queued for the owner or another qualified worker rather than silently completing.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `rollInjury` is live in the Night worker loop and can injure any employed hand including the foreman | `labor-system.ts:109-167,777-812` | source-verified |
| Injury roll uses PPE factor, safety certification, fatigue and heat factor | `labor-system.ts:120-147`; `labour-compliance.ts:152-180`; `safety-system.ts` | source-verified |
| `workerAvailable` gates injured hands; `assign_task` and `delegate_work_order` return `OPERATOR_EXHAUSTED` | `labor.ts:191-198`; `tools/registry/labor.ts:789-795`; `delegation.ts:472-474` | source-verified |
| Operator qualification revokes an existing binding on injury/fatigue | `scheduler/index.ts:239-266` (comment `:261`), called at `:516,759,1044,1135,1293` | source-verified |
| Paused operator bindings are released at day close; resume requires fresh qualification | `scheduler/carry-over.ts:346-352`, `resumeConditionsMet`, `autoResumeDecision` | source-verified |
| PPE purchase is a real tool that changes the injury factor | `labour-compliance.ts:409+`; `compliance-trade.md:53` | source-verified |
| Injury/fatigue/heat interaction produces a seeded comp claim | `labor-system.ts:805-812,920-967` | source-verified |
| Runtime injury draw or recovery path | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `buy_ppe` and `get_labour_compliance_status` (employment-compliance seam, `tools/registry/compliance.ts`; `lat.md/compliance-trade.md:53`). `assign_task` and `delegate_work_order` schemas as in stages 2/4. `get_worker_performance` is read-only. No tool directly calls `rollInjury`; it is a Night engine hook.

**Registration / availability predicate.** PPE tools registered once in the compliance domain; foreman assignment tools registered once as above. No duplicate names (`registry.ts:432-441`). Provider visibility via `registry.ts:520-522,586-599`.

**Handler.** `rollInjury` is module-private but has a live single caller at `labor-system.ts:777-788`. `buyPPE` writes stock and `ppeStatus(state).factor` is consumed at injury-roll time (`labor-system.ts:121`). `assign_task` rejects injured workers at `tools/registry/labor.ts:789-795`; `delegateWorkOrder` at `delegation.ts:472-474`.

**Engine mutation.** `rollInjury` returns a `WorkerInjuryState` (`kind`, `severity`, `daysRemaining` 2 or 4) written to `WorkerState.injury` (`labor-system.ts:789-791,850-857`); Night decrements `daysRemaining` (`:727-733`) and clears on recovery (`:854`). A serious injury occurs when not certified and fatigue > 60 (`:122`), so fatigue couples to severity. Injuries push `WORKER_INJURY` notices and a comp claim input (`:792-812`).

**Scheduler / Night caller.** Injury roll runs only at Night (`labor-system.ts:777-788`). `operatorQualifiedForOperation` refuses injured/exhausted operators for booking, dispatch and resume (`scheduler/index.ts:239-266`, multiple call sites at `:516,759,772,813,823,1044,1125,1135,1293`). `nightlyOperatorRelease` clears paused operator bindings at day close (`carry-over.ts:346-352`), and `autoResumeDecision` holds work until fresh gates are observed (`carry-over.ts:502`). Delegated work therefore stays queued/reassignable rather than completing silently.

**Persisted state + invariants.** `WorkerInjuryState` lives on `WorkerState.injury` (`labor.ts:4-8,34`); `daysRemaining` is a positive integer by construction (`labor-system.ts:140,165`). Invariants validate worker ids and labour state (`invariants.ts:11`); no dedicated injury invariant, but the field is bounded by the producing function. `assertStateInvariants` runs every tick (`invariants.ts:89`).

**Observation / alert.** `WORKER_INJURY` notice names the worker and injury kind (`labor-system.ts:792-799`); `WORKER_COMP_CLAIM` notice quotes the farm-paid cost (`:953-963`). `readiness.crew` publishes fatigue and `qualifiedOperations` so an agent can see an injured foreman has no qualifying operations (`observe-views.ts:1920-1934`). `get_worker_performance` exposes `incidentCount` (`worker-performance.ts:309,328`).

**Ledger / NAV settlement.** Covered injuries cost the farm deductible via `workersCompFarmCostCents` (`labour-management.ts:786-795`) and post `{insurance debit, cash credit}` once at Night (`labor-system.ts:934-967`). `postLedgerEntry` is the single balanced writer (`ledger.ts:132`); `assertLedgerBalanced` runs in the hub (`invariants.ts:698`). No cash mint.

**Exact source symbols.** `rollInjury` `labor-system.ts:110`; `createLaborSystem` `:623`; `workerAvailable` `labor.ts:191`; `ppeStatus`/`ppeHazardFactor` `labour-compliance.ts:152,166`; `operatorQualifiedForOperation` `scheduler/index.ts:239`; `nightlyOperatorRelease` `carry-over.ts:346`; `assertLedgerBalanced` `ledger.ts:214`. All `source-verified`.

## Gate detail

- **Exposed:** pass — safety-adjacent assignment tools registered once; injury itself is an engine hook (correctly not a public tool).
- **Reachable:** pass — injury reachable only at Night from real worked hours; PPE tool always available.
- **Executed:** pass — dispatcher routes assignments; Night roll and scheduler disqualification are live.
- **Effective:** pass — injury removes the foreman from availability; fatigue/PPE/cert change risk; comp premium/claim touch cash once.
- **Observable and recoverable:** pass — injury/comp notices and readiness view disclose the state; `OPERATOR_EXHAUSTED` + reassignment is the recovery path.
- **Settled and durable:** pass — injury days persist across ticks; ledger balanced.
- **Repeatable and economical:** technical pass; economic Not verifiable (no seeded injury outcome probed).

## Findings touching this stage

None material. The hidden fatigue-recovery lever (FW-07) indirectly affects injury severity; see `findings-and-fixes.md`.
