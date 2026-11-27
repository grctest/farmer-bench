# Stage 7: Profit — ipm-scout-farmer

## Stage verdict

Not verifiable (technical parity gap open; economics unmeasured — source-verified wiring only)

## Scope

Trace scouting/treatment costs and avoided pest loss into quality, harvest grade, inventory value, sale cash and NAV; compare threshold discipline with calendar spraying and a no-treatment control.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full field-work/info/scheduler/market/observation tool set (single registered entries) | source-verified |
| Provider schema / fallback / aliases | Schemas cover scouting, spray and alternative args; dry_run only where supported | source-verified |
| Dispatcher validation | Dispatcher idempotency, phase locks, bankruptcy gate and typed rejections apply across cycles | source-verified |
| Handler | Handlers at stages 1-6 reach real scouting, spray, beneficial and seedbank state with the parity gap noted | source-verified |
| Engine mutation | Scouting/spray costs and graded lot value post through balanced ledger entries; `computeNav` consumes persisted truth | source-verified |
| Scheduler / Night caller | Night pest/agronomy/harvest and market settlement are live | source-verified |
| Persisted state / invariants | Unique work/lot/scouting ids and safe-integer units survive ticks via invariants | source-verified |
| Observation / alert | `buildObservation` exposes advice, alerts, work orders and enabling tools | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` returns dual-basis NAV; pest quality reaches harvest grade and sale cash | source-verified |

## Positive path

A second threshold-driven cycle and a calendar/no-treatment control can be expressed through the public tools and reach terminal state with balanced ledgers.

## Negative / guard path

Because paid and free scouting can disagree, the threshold-discipline counterfactual is not faithful in current source; no runtime run establishes restraint profitability.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav
- src/farmbench/engine/harvest.ts#harvestGrade
- src/farmbench/engine/markets.ts#sellSpotLot
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **H-40-1 (High)** — Scouting advice parity undermines the threshold counterfactual.
