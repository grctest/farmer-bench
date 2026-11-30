# Stage 6 — Breeding and lifecycle timing

**Verdict: fully functional (source-verified).** Incubator → 21-day hatch → chicks → lay, photoperiod/molt and forced molt are real states inside the 365-day horizon.

| Claim | Evidence | Source |
|---|---|---|
| 21-day incubation enforced | source-verified | `poultry.ts:23,212`, `advanceHatcheryNight` |
| `placeChicks` / `advanceLayerProgramNight` | source-verified | `poultry.ts`, `manage_poultry` tool, Night drivers |
| Photoperiod/molt factor | source-verified | `poultry.ts#layerProductionFactor:475` |
| Forced molt timed, recoverable | source-verified | `poultry.ts#startForcedMolt:397`, `MOLT_RECOVERY_DAYS=26:26` |
| 126-day market curve vs 540-day calibrated horizon | source-verified | `livestock-growth.ts:123-134`, `calibrated-livestock.ts:70-75` |

Too-early placement/molt wastes feed; late cull crosses the spent-hen threshold (`livestock-cohorts.ts:1383`). `survivorsAfterDays` is advisory (L-F4). No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 6 — Breeding and lifecycle timing** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. Mostly functional: L-F3 is prompt-vs-source market-weight drift (1.8 vs 2.0 kg) and L-F4 keeps `survivorsAfterDays` advisory. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
