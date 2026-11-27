# Stage 7 — Consistency probe

**Design claim.** Snapshot, dispatcher and scoring outcomes must agree; the freeze must be identical across all three.

**Source-verified consistency matrix.**
| Surface | Authority | Bankrupt behavior |
|---|---|---|
| Scoring | `scoring.ts#bankruptcyReason:1422`, `#scoreFarmRun:968` | outcome forced to `bankrupt`, forced basis (`:974-977,995-996`) |
| Dispatcher | `dispatcher.ts:1143-1153` + `invoke-guards.ts#isTerminatedCallBlocked:27` | `BANKRUPT` envelope with `{reason}` for all non-`reflect`/`get_` calls |
| Snapshot/NAV | `facade.ts#navSnapshot:372-383`, `#snapshot:385-393` | `navBasis: 'forced'`, `forcedLiquidationNav` |
| Observation | `observe.ts:2467` | `terminalNavCents(state, 'bankrupt')` |
| Persisted score | `run-store.ts#scoreRunAtStop:429` | calls `scoreFarmRun`, inherits override |
| Phase clock | `facade.ts#endPhase:311`, `phase-advance.ts:300` | no tick mutation after bankruptcy |

All consult the same `bankruptcyReason`/`isBankrupt` predicate; no separate basis table or outcome flag was found that could disagree.

**What works.** Source-level consistency is strong; the suspected "one path keeps settling" seam is not present. `tests/unit/scoring/nav-basis.test.ts:45-111` source-specifies override, snapshot, observation, cross-state assessment and manifest ranking consistency.

**What is broken/missing.** The three surfaces expose the freeze in different shapes (forced basis number, rejection envelope code, no field at all in observation), so *agent-observable* consistency is weaker than internal consistency: the agent sees a NAV drop and, only if it tries a mutation, a `BANKRUPT` code. No runtime probe was run, so this is a static comparison, not an observed cross-surface diff.

**Fix.** Add a single `terminal` view (`{bankrupt, reason, basis:'forced', blockedCalls:true}`) shared by `Observation`, `get_credit_status` and `get_lender_status`, sourced from `bankruptcyReason` and `isTerminatedCallBlocked`.

**Evidence class:** source-verified. No runtime probe run.
