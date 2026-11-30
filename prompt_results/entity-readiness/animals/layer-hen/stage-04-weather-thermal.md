# Stage 4 — Weather and thermal conditions

**Verdict: fully functional (source-verified).** Realised weather (including spikes) reaches thermal stress, intake, egg output and mortality; observation warns of heat.

| Claim | Evidence | Source |
|---|---|---|
| `weatherForRunDay` → `runWx` | source-verified | `livestock.ts:377,496` |
| Thermal factor → intake/health | source-verified | `livestock-tick.ts:184-239`, `livestock-depth.ts:276` |
| Heat alert + enabling tool | source-verified | `observe-alerts.ts:1784-1788` |
| Photoperiod/molt seasonality | source-verified | `poultry.ts#layerProductionFactor:475` |

`lat.md/weather.md` and `lat.md/livestock-systems.md` describe these bands. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 4 — Weather and thermal conditions** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
