# Stage 8 — Products and quality grading

**Verdict: mostly functional (source-verified); L-F2/L-F5.** Eggs, spent hens and manure are graded from persisted state; the observation's egg figure and molt forecast are the gaps.

| Claim | Evidence | Source |
|---|---|---|
| Integer dozens from daily count | source-verified | `livestock-tick-helpers.ts#productUnitsPerHead:477`, `species-husbandry.ts#collect_eggs:233` |
| Range 1.12 premium | source-verified | `housing.ts#eggPremiumMultiplierFor` |
| Grade persisted on lot | source-verified | `livestock-processing.ts#processorDeliveryAcceptance`, lot grade field |
| Withdrawal blocks premium egg | source-verified | `livestock-health.ts#withdrawalTicksRemaining`, sale gate |
| Observation dailyOutput constant | **partial** | `livestock-depth.ts:428-463`, `observe-alerts.ts:2166` (L-F2) |
| No days-to-molt in observation | **partial** | `tools/registry/poultry.ts:238-249` has status fields only (L-F5) |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 8 — Products and quality grading** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. Mostly functional: L-F2 leaves the first-read `dailyOutput` row catalogue-derived; `poultryFlockObservation` fields are live. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
