# Stage 9 — When to sell or cull, and price by quality

**Verdict: fully functional (source-verified).** Cull eligibility is state-derived and the quote is read-only.

| Claim | Evidence | Source |
|---|---|---|
| `cullClassForHerd` spent rule | source-verified | `livestock-cohorts.ts:1383-1398` (age ≥400 / condition ≤2 / health <70; monthsLate cap 12) |
| 150¢/head spent hen | source-verified | `cullQuoteForHerd` (`registry-livestock.ts:2079-2111`) + catalog floor |
| No caller grade/price override | source-verified | `registry-livestock.ts:2240-2260` rejects upgrades; `markets.ts#spotQuoteForLot` |
| `get_cull_quote` pre-sale read | source-verified | `tools/registry/quotes.ts:409-440` |

Withdrawal/disease blocks shipment at every outlet. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 9 — When to sell or cull, and price by quality** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
