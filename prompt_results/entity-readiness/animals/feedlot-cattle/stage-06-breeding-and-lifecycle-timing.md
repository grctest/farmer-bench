# Stage 6 — Breeding and lifecycle timing

**Verdict: fully functional (source-verified).** Phase sequence starter ≤90/grower ≤365/finisher >365 with gain penalty 0.8/0.6; growth 380→650 kg in 180 d.

| Claim | Evidence | Source |
|---|---|---|
| `cattlePhaseForAgeDays` bands | source-verified | `livestock-ration.ts:129-136` |
| Gap gain penalty live | source-verified (now-fixed) | `livestock-ration.ts#cattlePhaseGainFactor:138-146`, `livestock-husbandry.ts:356`, `registry-livestock.ts:614` |
| 380→650 kg / 180 d / FCR 6 | source-verified | `livestock-growth.ts:63-74`, `weightAtAgeKg` |
| Fits 365-day horizon | source-verified arithmetic | 180 d finish |

Selling early forfeits carcass weight; holding past market burns feed at FCR 6. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 6 — Breeding and lifecycle timing** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
