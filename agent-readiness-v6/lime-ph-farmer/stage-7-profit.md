# Stage 7: Profit — lime-ph-farmer

## Stage verdict

Not verifiable (source-derived horizon impossibility documented)

## Scope

Corrected-pH sufficiency and yield against spend across a season and a second application cycle; the three-season staleness window versus the 365-day horizon; technical support separated from economic viability.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `soil_test`, `order_input`, `apply_lime`, harvest/sale tools registered | source-verified |
| Provider schema / fallback / aliases | Closed schemas; caller price keys rejected on sale | source-verified |
| Dispatcher validation | Night mutation refusal; closed required alternatives | source-verified |
| Handler | Test fee, lime deposit and inventory debit, harvest lots and sale settlement all reach handlers | source-verified |
| Engine mutation | `applyLime` + `phQualityFactor` alter persisted pH and yield; `limeStalenessYieldFactor` reads `field.lime` dates | source-verified |
| Scheduler / Night caller | Night agronomy/settlement consumes pH and lime status | source-verified |
| Persisted state / invariants | `field.lime` dates persist; `assertStateInvariants` holds at commits | source-verified |
| Observation / alert | Staleness is observable only after the configured window | source-verified |
| Ledger / NAV / scoring | Costs and sale value post once; `computeNav`/`scoreFarmRun` include cash, lots and stands | source-verified |

## Positive path

Source wiring supports test → recommend → order → apply → sufficiency → harvest → sale with cash and NAV derived from persisted pH.

## Negative / guard path

`LIME_STALE_SEASONS = 3` and `LIME_STALE_DAYS = 1095` mean staleness requires at least three seasons; within a 365-day run `limeStaleStatus` never reports stale, so the "stale-aware lime" second-cycle edge cannot be exercised (H-58-1). No runtime proof of persona profitability exists.

## Exact source citations

- src/farmbench/engine/soil-grading.ts#LIME_STALE_SEASONS#LIME_STALE_DAYS#limeStaleStatus#limeStalenessYieldFactor
- src/farmbench/engine/soil.ts#applyLime#phQualityFactor
- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun

## Evidence labels

**source-verified** for wiring and the source-derived horizon arithmetic; **committed-artifact** for the published reference; no **runtime-probed** claim. Economic viability is **not verifiable** from source.

## Stage-specific findings

- **H-58-1 (High)** — three-season staleness window exceeds the persona horizon.
