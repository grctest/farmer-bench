# Stage 7 — Profit

## Stage verdict

Not verifiable. Scheduling/diagnostic/veterinary costs, disease/quarantine outcomes, withdrawal-blocked sales, herd value, cash and NAV reconcile in current source, but no complete-programme-vs-gap runtime comparison was executed.

## Scope

Reconcile scheduling/diagnostic/veterinary costs, disease and quarantine outcomes, treatment withdrawal, blocked sales, herd value, cash and NAV across a complete-programme season and a deliberate-gap season.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Health/observation/livestock-sales tool entries. | source-verified |
| Provider schema / fallback / aliases | Health and sale fallback schemas. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Health and sale invokes. | source-verified |
| Engine mutation | `herd-health-programme.ts#runHealthDiagnostic`; `livestock-disease.ts#advanceHerdDisease`; `livestock-sale-gate.ts#livestockSaleGate`. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` health/disease passes. | source-verified |
| Persisted state / invariants | Herd health, cash, disease; `assertStateInvariants`. | source-verified |
| Observation | `get_herd_health_status`, `buildObservation`. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

A complete programme lowers disease risk and blocked sales, preserving herd value and NAV despite veterinary spend.

## Negative / guard path

A gap season raises disease/quarantine and withdrawal-blocked sales; the model does penalize infection risk via coverage, but no run quantified the delta.

## Evidence labels

Committed artifacts report seed 1 unprofitable with flagged seeds verified bidirectionally; no health-specific band (committed-artifact / historical).

## Citations

`src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`.

## Stage findings

- **PHH-12 — High (design) — not verifiable:** persona prevention economics cannot be established without a fixed-seed run and a health-specific band.
