# Stage 8: Profit — sprayer-hygiene-farmer

## Stage verdict

Not verifiable (technical gaps open; economics unmeasured — source-verified wiring only)

## Scope

Whether a 365-day year rewards clean equipment and punishes contamination/violations through efficacy, yield, fines and rework; repeat a changeover/spray cycle and verify terminal hygiene, compliance, ledger, NAV and invariants.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full hygiene/field-work/community/observation tool set (single registered entries) | source-verified |
| Provider schema / fallback / aliases | Schemas cover all handler args (verified in fallback JSON); dry_run only where supported | source-verified |
| Dispatcher validation | Dispatcher idempotency, phase locks, bankruptcy gate and typed rejections apply across cycles | source-verified |
| Handler | Handlers at stages 1-7 reach real hygiene, work-order, standing and fine state with the noted gaps | source-verified |
| Engine mutation | Cash, inventory, crop quality and standing post through balanced ledger/state changes; `computeNav` consumes persisted truth | source-verified |
| Scheduler / Night caller | Scheduler completion and Night compliance/inspection are live; rinsate detection is synchronous | source-verified |
| Persisted state / invariants | Unique records/ids, bounds and health fields survive ticks via `assertStateInvariants`/`assertSprayerHygieneState` | source-verified |
| Observation / alert | `buildObservation` publishes hygiene alerts, spray-stop status, fines and enabling tools | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` returns dual-basis NAV; standing/soil quality and fines affect the score | source-verified |

## Positive path

A second clean changeover and spray cycle reaches terminal state with bounded hygiene records, a balanced ledger, cleared residue and a reconciled NAV.

## Negative / guard path

Free storage seeding and global contamination clearing mean some cost/efficacy consequences are not faithfully priced; no runtime run establishes clean-equipment profitability.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun#environmentalQualityBreakdown
- src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-36-2 (Medium)** — Storage truth gap.
- **M-36-4 (Medium)** — Contamination clearing gap.
