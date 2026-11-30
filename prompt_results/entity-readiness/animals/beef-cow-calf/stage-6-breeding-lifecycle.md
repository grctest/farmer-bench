# Stage 6 — Breeding and lifecycle timing

**Verdict: mostly functional (source-verified); C-F1/C-F2.** 450-day/BCS-2.5 gate, 283-day gestation, 343-day interval, sire EPDs and colostrum are live; THI effect and seeded in-run calving proof are the gaps.

| Claim | Evidence | Source |
|---|---|---|
| `BREEDING_WINDOWS` cow 450/2.5/283 | source-verified | `livestock-breeding.ts:36-45` |
| Gestation persists across phases | source-verified | `advanceHerdGestation:233-280`, `livestock-tick.ts:706` |
| Sire `beef-001` EPDs shift calf | source-verified | `livestock-genetics.ts:237,258`, `genetics.json:42-50` |
| Growth 35/250/550/650 kg, 540 d | source-verified | `livestock-growth.ts:99-110` |
| THI→conception | **gap** | C-F1 |
| Seeded calving before day 365 | **not re-probed** | C-F2 (arithmetic fits) |

Early breeding fails by gate; too-late misses the calving window. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 6 — Breeding and lifecycle timing** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: C-F2/C-F3 are verification limits (no fixed-seed calving/dystocia probe), not proven engine defects. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
