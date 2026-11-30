# Stage 9 — When to sell and price by quality

**Verdict: fully functional (source-verified).** Readiness gate, grade-discounted price and single settlement are live.

| Claim | Evidence | Source |
|---|---|---|
| `livestockSaleGate` / `cullClassForHerd` ready branch | source-verified | `livestock-sale-gate.ts:274-411`, `livestock-cohorts.ts:1400-1423` |
| Lower grade / withdrawal reduces or blocks price | source-verified | `grade-discounts.ts`, withdrawal gate |
| 210¢/lb graded, no caller override | source-verified | catalog + `markets.ts#spotQuoteForLot` |
| Cash posts once | source-verified | `ledger.ts#postLedgerEntry` |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 9 — When to sell and price by quality** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
