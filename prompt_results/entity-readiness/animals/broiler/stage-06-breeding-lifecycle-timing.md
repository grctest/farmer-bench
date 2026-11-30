# Stage 6 — Breeding and lifecycle timing

**Verdict: fully functional (source-verified).** Incubator → 21-day hatch → chicks → 63-day grow-out to ~3.5 kg; second batch can start immediately.

| Claim | Evidence | Source |
|---|---|---|
| 21-day hatchery seam | source-verified | `poultry.ts:23,212`, `setIncubatorEggs`/`advanceHatcheryNight`/`placeChicks` |
| 3.5 kg near day 63 | source-verified | `livestock-growth.ts:51-62`, `weightAtAgeKg` |
| Phase gain penalty | source-verified | `livestock-ration.ts:112-127`, `evaluateRation` |
| Fits 365-day horizon; reusable | source-verified (arithmetic) | 21+63 ≈ 84 d; `manage_poultry` reusable |

Too-early sale forfeits live weight (`live_sale_only`); too-late burns feed at worsening FCR. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 6 — Breeding and lifecycle timing** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Fully functional now: the dedicated `market_ready` class closes the former B-F5 gap. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
