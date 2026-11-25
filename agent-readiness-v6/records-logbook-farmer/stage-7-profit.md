# Stage 7: Profit — records-logbook-farmer

## Stage verdict

Not verifiable (technical gaps open; economics unmeasured — source-verified wiring only)

## Scope

Reconcile avoided penalties, audit credits, rework, filing fees, cash, liabilities and NAV across a complete-record season and a deliberate-gap season.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full records/compliance/verification/finance tool set (single registered entries) | source-verified |
| Provider schema / fallback / aliases | Schemas cover action/duty/report args; dry_run only where supported | source-verified |
| Dispatcher validation | Dispatcher idempotency, phase locks, bankruptcy gate and typed rejections apply across cycles | source-verified |
| Handler | Handlers at stages 1-6 reach real log, filing and verification state with the noted gaps | source-verified |
| Engine mutation | Penalties, audit credit and rework post through balanced ledger/state changes; `computeNav` consumes persisted truth | source-verified |
| Scheduler / Night caller | Night compliance sweeps are live; auto-record on completion is not | source-verified |
| Persisted state / invariants | Unique log/report/verification ids and bounded records survive ticks via invariants | source-verified |
| Observation / alert | `buildObservation` exposes coverage, deadlines, alerts and enabling tools | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` returns dual-basis NAV and `stewardshipSignals` audit credit | source-verified |

## Positive path

A complete-record and a deliberate-gap season can both be expressed through the public tools and reach terminal state with balanced ledgers and reconciled NAV.

## Negative / guard path

Because evidence can be self-attested and completion is not auto-filed, the modeled penalty/credit differential is not a faithful measure; no runtime run establishes persona profitability.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun#stewardshipSignals
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-38-1 (Medium)** — Auto-record gap.
- **M-38-2 (Medium)** — Evidence trust gap.
