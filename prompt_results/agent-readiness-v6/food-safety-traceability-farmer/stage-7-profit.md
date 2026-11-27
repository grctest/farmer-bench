# Stage 7: Profit — food-safety-traceability-farmer

## Stage verdict

Not verifiable (technical gaps open; economics unmeasured — source-verified wiring only)

## Scope

Reconcile rejected and completed sales, fines, inventory removal, receivables, cash and NAV over a clean and a deliberately blocked cycle; separate gate support from persona economics.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full livestock/marketing/evidence/observation tool set (single registered entries) | source-verified |
| Provider schema / fallback / aliases | Schemas cover product/lot/price/evidence args; dry_run only where supported | source-verified |
| Dispatcher validation | Dispatcher idempotency, phase locks, bankruptcy gate and typed rejections apply across cycles | source-verified |
| Handler | Handlers at stages 1-6 reach real treatment, lot, sale and audit state with the noted gaps | source-verified |
| Engine mutation | Cash, receivables, inventory and fines post through balanced ledger entries; `computeNav` consumes persisted truth | source-verified |
| Scheduler / Night caller | Night market/delivery/processing sweeps are live; residue test is synchronous at sale | source-verified |
| Persisted state / invariants | Unique treatment/lot/sale/audit ids and bounded records survive ticks via invariants | source-verified |
| Observation / alert | `buildObservation` exposes sale blocks, withdrawal, standing and audit readiness with enabling tools | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` returns dual-basis NAV and `stewardshipSignals` audit credit | source-verified |

## Positive path

A clean cycle and a blocked cycle can both be expressed through the public tools and reach terminal state with balanced ledgers, cleared receivables and reconciled NAV.

## Negative / guard path

The day-dependent residue draw and pre-gate fine mean the punished path is not reliably reproducible from source; no runtime run establishes persona profitability.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-37-1 (Medium)** — Outcome stability gap.
- **M-37-4 (Medium)** — Evidence status gap.
