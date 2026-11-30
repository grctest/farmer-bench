# Stage 9 — When to wean, sell or cull, and price by quality

**Verdict: fully functional (source-verified).** Wean/market weights, open-cow cull and state-derived grades drive settlement.

| Claim | Evidence | Source |
|---|---|---|
| `cullClassForHerd` open_cow rule | source-verified | `livestock-cohorts.ts:1468-1479` (open / daysOpen>90 / BCS≤2) |
| Cull cow 140,000¢ | source-verified | `cullQuoteForHerd:2079-2111` |
| Price by grade/condition | source-verified | `grade-discounts.ts`, sale gate |
| Every outlet same truth | source-verified | `livestockSaleGate`, caller labels ignored |

Early calf sale forfeits value; late cull wastes feed at FCR 6. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 9 — When to wean, sell or cull, and price by quality** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: C-F4 is a missing pre-sale calf-grade quote. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
