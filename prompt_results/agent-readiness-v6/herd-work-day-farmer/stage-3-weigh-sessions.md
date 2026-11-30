# Stage 3 — Weigh sessions (Herd-work-day farmer)

Current-source snapshot for stage 3. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** manage_herd_work action=weigh (M/A/E) with sessionId/session_id
- **Registration / availability / phase:** M/A/E phase; one-time completion guard
- **Handler → engine mutation:** registry/herd-work.ts weigh → engine/herd-work.ts#runWeighSession seeded reading
- **Scheduler / Night caller:** No separate Night caller; completion synchronous
- **Persisted state and invariants:** avgWeightKg updated from seeded reading; DEFAULT_CULL_WEIGHT_KG fallback for unweighed
- **Observation / alert:** session result and weight surfaced; decision projection reads weight
- **Ledger / NAV settlement:** no direct cash; cull/processor valuation uses persisted weight
- **Exact source symbols:** engine/herd-work.ts#runWeighSession; engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single weigh registration.
- **Reachable:** opening herd/session prerequisites apply.
- **Executed:** handler mutates real state; completion one-time.
- **Effective:** seeded reading updates weight; no caller weight accepted.
- **Observable and recoverable:** result discloses reading and completion.
- **Settled and durable:** weight persists; invariants hold.
- **Repeatable and economical:** repeat weigh fails safely; no season run.

## Findings touching this stage

- **HW-02 [Medium]** Operator qualification echoes caller skill only on rejection — see findings-and-fixes.md.
- **HW-05 [RESOLVED]** weight baseline, cold chain and efficacy wiring live — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
