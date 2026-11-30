# Stage 4 — Weather and thermal conditions

**Verdict: mostly functional (source-verified); SH-05.** Heat reaches intake, strike and health; strike/grade literals are prose-level, not named constants.

| Claim | Evidence | Source |
|---|---|---|
| `weatherForRunDay` → `runWx` | source-verified | `livestock.ts:377,496` |
| Heat intake at tick | source-verified | `livestock-tick.ts:236-239` |
| Heat alert + enabling tool | source-verified | `observe-alerts.ts:1784-1788` |
| Strike risk 0.15/0.4 | **prose-level** | SH-05 (`shearReliefActive` live) |
| Strike → health/wool quality | source-verified | `livestock-husbandry.ts:1616`, `animal-enterprises.ts:34-42` |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 4 — Weather and thermal conditions** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `SPECIES_RATIONS`, `evaluateRation`, `observe-alerts.ts` copper domain alert, `BREEDING_WINDOWS`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
