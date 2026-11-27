# Stage 7: Profit — beneficial-insects-farmer

## Stage verdict

Not verifiable (source-verified wiring; no runtime proof)

## Scope

Timely, mistimed, repeated and omitted releases through yield, crop sale gates, cash, inventory and NAV over a fixed-seed 365-day horizon.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `release_beneficials`, `manage_greenhouse`, `spray_field`, harvest/sale tools registered | source-verified |
| Provider schema / fallback / aliases | Closed schemas for release and spray actions | source-verified |
| Dispatcher validation | Night mutation refusal, closed required alternatives | source-verified |
| Handler | Releases post cash once; sprays settle costs and clear releases; harvest creates graded lots | source-verified |
| Engine mutation | Suppression factors affect quality/yield; greenhouse counter affects disease factor | source-verified |
| Scheduler / Night caller | Night agronomy/greenhouse passes consume persisted release state | source-verified |
| Persisted state / invariants | Releases, ledger and greenhouse state persist across ticks/year boundaries | source-verified |
| Observation / alert | No release expiry alerts; next enabling tool is not published (M-61-2) | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry` once per release; `computeNav`/`scoreFarmRun` include cash and graded lots | source-verified |

## Positive path

Source wiring supports release → Night suppression → harvest → sale with cash and NAV derived from persisted release state.

## Negative / guard path

H-61-1 means a single-release strategy pays cash with no live quality benefit; no fixed-seed run was executed, so timely-versus-mistimed-versus-omitted NAV deltas are unmeasured.

## Exact source citations

- src/farmbench/engine/beneficials.ts#releaseBeneficials#beneficialSuppression
- src/farmbench/engine/agronomy.ts#createAgronomySystem#fieldPestSuppression
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun

## Evidence labels

**source-verified** for wiring; **committed-artifact** for the lens-counterfactual baseline; no **runtime-probed** claim. Economic viability is **not verifiable** from source.

## Stage-specific findings

- No new finding; the economic consequences of H-61-1 remain unmeasured.
