# Stage 7: Profit — seedbed-plant-population-farmer

## Stage verdict

Not verifiable (source-verified wiring; no runtime proof)

## Scope

Seed, machine/operator time, fuel/wear, establishment loss, replant, yield and NAV; repeat planting-to-stand cycles and a year boundary; technical support separated from economic viability.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_field`, `start_work_order`, `activate_work_order`, `harvest_field` and sale tools are registered | source-verified |
| Provider schema / fallback / aliases | Closed schemas for setup/activation keys; caller price keys rejected on sale | source-verified |
| Dispatcher validation | Night mutation refusal, closed schemas, dry-run gate | source-verified |
| Handler | Planting posts seed once for bound orders; activation consumes capacity; harvest creates graded lots | source-verified |
| Engine mutation | Establishment factors and stress change yield/quality at stand completion and Night passes | source-verified |
| Scheduler / Night caller | `runScheduler` and `createAgronomySystem` drive the lifecycle | source-verified |
| Persisted state / invariants | Stand, work-order, inventory, ledger and cash persist across ticks/year boundaries | source-verified |
| Observation / alert | Advice and observations expose enabling tools and deadlines | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry` once per action; `computeNav`/`scoreFarmRun` include stands and lots | source-verified |

## Positive path

Source wiring supports a plant → stand → Night stress → harvest → sale path whose cash and NAV derive from persisted stand truth.

## Negative / guard path

A proposed/queued order cannot mint a stand or value; a rejected replant leaves the failed stand intact. No fixed-seed season was executed, so persona-level profitability and repeat-cycle economics are unmeasured.

## Exact source citations

- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion
- src/farmbench/engine/agronomy.ts#createAgronomySystem
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun

## Evidence labels

**source-verified** for wiring; **committed-artifact** for the published reference; no **runtime-probed** claim. Economic viability is **not verifiable** from source.

## Stage-specific findings

- No new finding; unresolved economics are listed in [verification.md](verification.md).
