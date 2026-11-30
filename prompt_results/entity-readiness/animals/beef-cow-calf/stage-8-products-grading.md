# Stage 8 — Products and quality grading

**Verdict: mostly functional (source-verified); C-F4.** Grades derive from persisted weight/EPD/health; cull quote is exposed, calf pre-sale grade is not.

| Claim | Evidence | Source |
|---|---|---|
| Calf/cull grade from persisted truth | source-verified | `livestock-processing.ts#processorDeliveryAcceptance:738,792-800` |
| 150,000¢ calf / 140,000¢ cull cow | source-verified | catalog + cull curves |
| `get_cull_quote` pre-sale | source-verified (now-fixed) | `tools/registry/quotes.ts:409-440` |
| No caller override | source-verified | `registry-livestock.ts:2240-2260` rejects upgrades |
| Pre-sale calf grade | **gap** | C-F4 |

Withdrawal/disease blocks premium shipment. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 8 — Products and quality grading** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: C-F4 leaves no pre-sale calf-grade tool; C-F5 leaves manure flows unpinned by an assertion. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
