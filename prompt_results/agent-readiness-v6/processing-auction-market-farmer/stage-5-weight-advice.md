# Stage 5 — Weight advice

## Stage verdict

Partially functional. `manage_markets action=weight` accepts documented cattle/hog aliases and `weightKg` and returns a real weight-class recommendation; it is advisory only and cannot invent a price or bypass a gate (source-verified; runtime not re-probed).

## Scope

Trace `manage_markets action=weight` for cattle/hog aliases and `weightKg`: whether advice changes a timing decision or is clearly advisory, and whether it can mint price or bypass a gate.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (order 114, phase `M/A/E`, action `weight`). | source-verified |
| Provider schema / fallback / aliases | Fallback admits `action`, `species`, `weightKg`, `crop`; aliases `cattle|feedlot|beef_cow_calf|dairy_cow` → `cattle`, `hog|swine|pig` → `hog`. | source-verified |
| Dispatcher validation | `validateToolArgs`; unsupported species/action → `VALIDATION_ERROR`. | source-verified |
| Handler | `registry/market-rhythm.ts:63-95` normalizes species, reads `numberArg(input,'weightKg',0)` and returns `weightClassAdvice(weightKg, species)` with a `requestedSpecies` disclosure. | source-verified |
| Engine mutation | None — `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` (:155) is pure; `advanceMarketRhythmNight` advances report rhythm, not the advice result. | source-verified |
| Scheduler / Night caller | No Night consumer of the advice result; sale timing remains an agent decision. | source-verified |
| Persisted state / invariants | No state write. | source-verified |
| Observation | `marketRhythmAlerts`, `buildObservation` calendar notices. | source-verified |
| Ledger / NAV / scoring | No posting; price always from catalog via sale handlers. | source-verified |

## Positive path

An agent asks for `species='cattle', weightKg=620` and receives a target-class recommendation that informs whether to wait or send to processor.

## Negative / guard path

Sheep or an unknown species returns `VALIDATION_ERROR`; the advice never changes `priceCentsPerHead` or the sale gate result.

## Citations

`src/farmbench/tools/registry/market-rhythm.ts:20-103`; `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`, `#advanceMarketRhythmNight`; `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`.

## Stage findings

- No wiring defect confirmed; the stage is advisory by design and honestly described as such.
