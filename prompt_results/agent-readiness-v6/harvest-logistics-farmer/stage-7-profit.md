# Stage 7: Profit — harvest-logistics-farmer

## Stage verdict

Not verifiable (technical gates partial; economics unmeasured — source-verified wiring only)

## Scope

Whether a 365-day year rewards coordinated harvest and punishes starvation, overlap, late cancellation and straw mistakes through real yield/cost effects; repeat a cycle and check terminal state.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full public surface for harvest, finance and scheduler stages (all single registered entries) | source-verified |
| Provider schema / fallback / aliases | Schemas/fallbacks cover the action/argument surface; dry_run advertised only where supported | source-verified |
| Dispatcher validation | Dispatcher idempotency, phase locks, bankruptcy gate and typed rejections apply across the repeat cycle | source-verified |
| Handler | Handlers at stages 1-6 route to real or advisory engine seams as documented above | source-verified |
| Engine mutation | Real effects: immediate contractor cash/work, fuel/wear, harvest lots, NAV; advisory: cart starvation and straw fate | source-verified |
| Scheduler / Night caller | Night finance and scheduler run; contractor booking settlement does not | source-verified |
| Persisted state / invariants | Invariants and snapshots survive ticks; optional seams valid when present | source-verified |
| Observation / alert | `buildObservation` reports postings, cashRunway, work orders, alerts and deadline enabling tools | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` compares opening vs terminal NAV on policy basis and returns `profitable` | source-verified |

## Positive path

A second harvest cycle can be expressed through the same tools and reaches terminal state with balanced ledger and reconciled NAV; the scripted committed artifact demonstrates a full 365-day path for the scripted driver only.

## Negative / guard path

A starved-cart or straw-mistake path has no score consequence in current source, so the persona's loss side is not implemented; no runtime run establishes that coordination is profitable.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun
- src/farmbench/engine/scoring.ts#computeNav
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## Stage-specific findings


- **H-33-2 (High)** — Starvation/straw profit levers have no production caller.
- **H-33-1 (High)** — Future contractor costs do not settle, so cost realism is incomplete.
