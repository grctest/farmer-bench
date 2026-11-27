# Stage 7 — Profit

## Stage verdict

Not verifiable. Certification/PPE/compliance spend, injuries, lost labour, claims, sick pay, cash and NAV reconcile in current source, but no protected-vs-unprotected runtime comparison was executed and safety has no opportunity seam.

## Scope

Reconcile certification/PPE/compliance spend, injuries, lost labour, claims, sick pay, cash and NAV across protected and unprotected crews; separate injury prevention from persona economics.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Labour/compliance/observe tool entries. | source-verified |
| Provider schema / fallback / aliases | Fallback schemas for labour/compliance args. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Labour/compliance invokes. | source-verified |
| Engine mutation | `labour-system.ts#rollInjury`/owner pass; `labour-management.ts#workersCompClaimCents`; `labour-compliance.ts` filings. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` injury/penalty passes. | source-verified |
| Persisted state / invariants | Injuries, claims, filings, cash; `assertStateInvariants`. | source-verified |
| Observation | `get_safety_status` thin; no safety profit opportunity. | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`. | source-verified |

## Positive path

A protected crew avoids injuries and claims, preserving labour and NAV relative to an unprotected crew.

## Negative / guard path

Injuries cause lost labour and claims; caller cannot forge a safety score. No runtime control comparison exists.

## Evidence labels

Committed artifacts report seed 1 unprofitable with flagged seeds verified bidirectionally; no safety-specific band (committed-artifact / historical).

## Citations

`src/farmbench/engine/labor-system.ts#rollInjury`; `src/farmbench/engine/labour-management.ts#workersCompClaimCents`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Stage findings

- **WSP-7 — Low — still-open:** safety is absent from the profit-opportunity catalog; no runtime persona economics.
