# Stage 7 — Outcome and repeatability

Stage verdict: Not verifiable from source — result codes, dedupe, invariant checks, and terminal guards are traceable, but no fixed-seed 365-day defensive run including a denied/late claim and unmitigated incident was executed.

## Scope

Run the defensive loop through day 365 with a denied/late claim and an unmitigated incident; verify solvency, result-code reachability, invariant durability, and a second policy/claim cycle; report economic survival separately.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | stage 1–6 entries; no outcome-only tool | source-verified |
| Provider schema / fallback / aliases | n/a | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (typed codes, idempotency, bankruptcy, horizon) | source-verified |
| Handler | claim/incident handlers return typed codes | source-verified |
| Engine mutation | `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`, `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#bankruptcyReason` | source-verified |

## Positive path (source-traceable only)

Typed result codes cover claim/appeal/incident rejections; duplicate claims/appeals are deduplicated; bankruptcy stops mutation; `scoreFarmRun` reports both NAV bases.

## Negative / guard path

A late claim posts `INSURANCE_CLAIM_BLOCKED`/`CLAIM_LATE`; an unmitigated incident posts a bounded loss per deadline; harness faults are separated from agent validation errors by `src/farmbench/tools/tool-codes.ts#classifyToolError`.

## Unresolved checks

- No fixed-seed 365-day defensive run, no denied/late claim or unmitigated incident probe, and no terminal-state/harness-fault check.
- Solvency under the published cost model and second policy/claim cycle are unmeasured.

## Source citations

- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`, `#classifyToolError`
- `src/farmbench/engine/scoring.ts#bankruptcyReason`, `#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Findings

No new source defect. Economic result: not verifiable; technical result: partial due to F16-01.
