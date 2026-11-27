# Stage 7: Profit — contract-derivatives-marketer-farmer

## Stage verdict

Not verifiable (technical gaps open; economics unmeasured — source-verified wiring only)

## Scope

Whether a 365-day year rewards locked prices and punishes shortfalls, defaults, rolls, cancellations and adverse hedges through real postings; repeat a contract/option cycle and verify terminal ledger, receivables, margin, both NAV bases and invariants.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full markets/options/finance read and mutation surface (single registered entries) | source-verified |
| Provider schema / fallback / aliases | Schemas/fallbacks cover published args; dry_run only where supported | source-verified |
| Dispatcher validation | Dispatcher idempotency, phase locks, bankruptcy gate and typed rejections apply across cycles | source-verified |
| Handler | Handlers at stages 1-6 reach real contract/option/receivable state with the noted gaps | source-verified |
| Engine mutation | Cash, receivables, margin and inventory post through balanced ledger entries; `computeNav` consumes persisted truth | source-verified |
| Scheduler / Night caller | Night market/margin/collection sweeps are live; contract settlement is live | source-verified |
| Persisted state / invariants | Unique contract/position/collection ids and safe-integer units hold under `assertStateInvariants` | source-verified |
| Observation / alert | `buildObservation` publishes positions, standing, receivables and deadlines with enabling tools | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` returns dual-basis NAV; `deferredSaleClawbackCents` prices unsettled receivables | source-verified |

## Positive path

A second contract/option cycle reaches terminal state with a balanced ledger, cleared receivables, released margin and a reconciled dual-basis NAV in the score breakdown.

## Negative / guard path

The physical-hedge and market-quote gaps mean some advertised margin protections are not enforced; no runtime run establishes that this persona is profitable or that defaults/shortfalls are punished as intended.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav#deferredSaleClawbackCents
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-35-1 (Medium)** — Hedge constraint absent.
- **M-35-2 (Medium)** — Caller price fallback.
