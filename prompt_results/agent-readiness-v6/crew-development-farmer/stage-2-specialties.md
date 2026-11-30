# Stage 2 — Specialties (Crew-development farmer)

Current-source snapshot for stage 2. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_workforce action=specialty (M/A/E) with closed specialty id and workerId/worker_id
- **Registration / availability / phase:** Closed WORKER_SPECIALTIES ids; employed-worker prerequisite
- **Handler → engine mutation:** registry/workforce.ts specialty → workforce.ts#setWorkerSpecialty
- **Scheduler / Night caller:** Skill fed to scheduler capacity and harvest quality at binding
- **Persisted state and invariants:** specialty on worker seam; skill floor checked from worker state
- **Observation / alert:** rejection names train_worker; score view shows specialty
- **Ledger / NAV settlement:** no direct ledger cost; specialty affects qualified assignment
- **Exact source symbols:** engine/workforce.ts#WORKER_SPECIALTIES#setWorkerSpecialty; engine/scheduler/index.ts#operatorQualifiedForOperation

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single specialty registration with aliases.
- **Reachable:** employed worker required.
- **Executed:** handler mutates worker seam after skill check.
- **Effective:** specialty reaches scheduler qualification and capacity.
- **Observable and recoverable:** skill floor rejection names enabling tool.
- **Settled and durable:** seam persists; invariants survive tick.
- **Repeatable and economical:** retrain/retry works; no season run.

## Findings touching this stage

- **CW-02 [Medium]** Specialty floors can be met by training alone with no certificate — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CW-02 remains open in current source. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Historical stage analysis above is retained; no runtime probe was run.
