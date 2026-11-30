# Stage 3 — Certification and training (Crew-development farmer)

Current-source snapshot for stage 3. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** train_worker (M/A/E), manage_workforce action=certify (M/A/E)
- **Registration / availability / phase:** Paid seeded exam; named safety certificates; employed-worker prerequisite
- **Handler → engine mutation:** labour-management.ts#trainWorker → workforce.ts#attemptCertification → ledger payroll
- **Scheduler / Night caller:** Certificates consumed by spray/PPE gates at work-order binding
- **Persisted state and invariants:** skill and certificate persisted on worker
- **Observation / alert:** result discloses exam outcome and credential
- **Ledger / NAV settlement:** exam fee and training cost post to ledger/payroll once
- **Exact source symbols:** engine/workforce.ts#attemptCertification; engine/labour-management.ts#trainWorker; tools/registry/labor-training.ts

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single certify/train registration per tool.
- **Reachable:** employed worker and fee prerequisites apply.
- **Executed:** seeded exam mutates skill/cert on pass.
- **Effective:** certificate gates dangerous work; specialty path does not require one (CW-02).
- **Observable and recoverable:** exam outcome disclosed; enabling tools on rejection.
- **Settled and durable:** fee posts once; seam persists.
- **Repeatable and economical:** re-exam retry works; no season run.

## Findings touching this stage

- **CW-02 [Medium]** Specialty floors can be met by training alone with no certificate — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CW-02 remains open in current source. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Historical stage analysis above is retained; no runtime probe was run.
