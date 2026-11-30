# Stage 3 — Arrival control (Biosecurity and reportable-disease farmer)

Current-source snapshot for stage 3. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** buy_livestock (M/A/E), manage_livestock action=movement/movement_permit/movement_paperwork (M/A/E)
- **Registration / availability / phase:** Livestock/movement domain; permit requires arrival standstill truth
- **Handler → engine mutation:** registry-livestock-sales.ts#buyLivestock → appendHerdMovement; registry-livestock-followups.ts → issueMovementCertificate
- **Scheduler / Night caller:** Night arrivalStandstill uses movements and purchaseOnFile
- **Persisted state and invariants:** movements ring, purchaseOnFile and evasionMarker persisted on herd
- **Observation / alert:** permit echoes certificateSource:'state', ignoredArgs and evasion flag
- **Ledger / NAV settlement:** evasion violation/fine posted; BF-02 defers deterministic fine to sale
- **Exact source symbols:** engine/livestock-movements.ts#appendHerdMovement#issueMovementCertificate#certificateForHerd#HERD_MOVEMENT_CAP; tools/livestock/registry-livestock-followups.ts

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single movement-certificate registration with aliases.
- **Reachable:** arrival standstill and certificate prerequisites state-derived.
- **Executed:** permit handler persists marker/movement and calls real mutation.
- **Effective:** unreported/contact exposure quarantines the contacted flock.
- **Observable and recoverable:** notice ids day-only (BF-04); evasion flag in result.
- **Settled and durable:** certificate identity survives cap eviction (BF-03 resolved).
- **Repeatable and economical:** repeatable cycles; caller-supplied certificates rejected.

## Findings touching this stage

- **BF-02 [Medium]** Unreported HPAI evasion fine is deferred to a later sale — see findings-and-fixes.md.
- **BF-04 [Low]** Evasion and contact-spread notices use day-only ids — see findings-and-fixes.md.
- **BF-03 [RESOLVED]** certificate identity survives movement-cap eviction — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — BF-02, BF-04 remain open in current source. Current relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
