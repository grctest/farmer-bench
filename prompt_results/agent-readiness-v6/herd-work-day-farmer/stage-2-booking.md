# Stage 2 — Booking (Herd-work-day farmer)

Current-source snapshot for stage 2. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_herd_work action=schedule (M/A/E) with herdId/herd_id, kind, optional day; trim→hoof_trim
- **Registration / availability / phase:** Closed kinds hoof_trim/weigh/drench; operator qualification gate
- **Handler → engine mutation:** registry/herd-work.ts schedule → engine/herd-work.ts#scheduleHerdWorkDay posts cost and appends session
- **Scheduler / Night caller:** No scheduler/Night caller for a booked session (HW-01)
- **Persisted state and invariants:** session record persisted; cost posted once
- **Observation / alert:** due-session alerts from herdDecisionProjection
- **Ledger / NAV settlement:** booking cost to ledger once; no work-order binding
- **Exact source symbols:** tools/registry/herd-work.ts#invoke; engine/herd-work.ts#scheduleHerdWorkDay

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single schedule registration; trim alias admitted.
- **Reachable:** livestock/herd-work domains and operator check apply.
- **Executed:** handler mutates session state, not a work order (HW-01).
- **Effective:** booking adds a muster record but no queued execution.
- **Observable and recoverable:** caller skill ignored only on rejection (HW-02).
- **Settled and durable:** cost posts once; session survives tick.
- **Repeatable and economical:** second booking fails safely; no dispatcher probe.

## Findings touching this stage

- **HW-01 [Medium]** Booking creates a muster record, not a scheduler work order — see findings-and-fixes.md.
- **HW-02 [Medium]** Operator qualification echoes caller skill only on rejection — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — HW-01, HW-02 remain open in current source. Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
