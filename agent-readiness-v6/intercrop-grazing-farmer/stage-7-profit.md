# Stage 7: Profit — intercrop-grazing-farmer

## Stage verdict

Not verifiable (source-verified wiring; no runtime proof)

## Scope

Companion seed, grazing labor, feed value, manure/nutrient return, competition, termination timing, yield and NAV; repeat plant-graze-terminate cycles and a year boundary; technical support separated from economic viability.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, field-work and sale tools registered | source-verified |
| Provider schema / fallback / aliases | Closed schemas for direct companion actions | source-verified |
| Dispatcher validation | Night mutation refusal; herd domain prerequisite for grazing | source-verified |
| Handler | Companion actions post seed/labor once and mutate field/herd state directly | source-verified |
| Engine mutation | Intercrop competition, N/residue and herd reserve effects reach agronomy and livestock Night passes | source-verified |
| Scheduler / Night caller | `createAgronomySystem` and `advanceHerdForTick` consume persisted companion state | source-verified |
| Persisted state / invariants | Companion, paddock, herd and ledger state persist across ticks/year boundaries | source-verified |
| Observation / alert | Companion/herd status and alerts expose enabling tools (subject to M-60-1) | source-verified |
| Ledger / NAV / scoring | Costs and sale value post once; `computeNav`/`scoreFarmRun` include stands, livestock and lots | source-verified |

## Positive path

Source wiring supports a repeat plant → graze → terminate cycle whose costs and feed/N benefits reach cash, herd state and NAV from persisted truth.

## Negative / guard path

Missing enabling alerts, zero-input rest regrowth and unpriced manure handling weaken the economic signal; no fixed-seed run was executed, so persona profitability is unmeasured.

## Exact source citations

- src/farmbench/engine/agronomy.ts#createAgronomySystem
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick
- src/farmbench/engine/intercropping.ts#plantIntercrop#grazeCoverCrop#terminateIntercrop
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun

## Evidence labels

**source-verified** for wiring; **committed-artifact** for the published reference; no **runtime-probed** claim. Economic viability is **not verifiable** from source.

## Stage-specific findings

- No new finding; unresolved economics are listed in [verification.md](verification.md).
