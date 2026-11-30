# Stage 2 — Housing and siting

**Verdict: mostly functional (source-verified); FF-F2/FF-F3.** Facility caps are enforced; pre-commit disclosure and mud/cold-pen factor are the gaps.

| Claim | Evidence | Source |
|---|---|---|
| `HERD_HOUSING_CAPS.feedlot = 60` | source-verified | `livestock-constants.ts:54`, `buyLivestock:1459` |
| Confinement 600 / open lot 1,000 | source-verified | `animals.json:231-250`, bound `buyLivestock:1582-1610` |
| Facility affects manure/compliance | source-verified | is_cfo/drainage handling paths |
| Pre-purchase facility/THI/pen disclosure | **gap** | FF-F2 (`get_herd_guide` has no such rows) |
| Mud/cold-pen penalty | **gap** | FF-F3 |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 2 — Housing and siting** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: FF-F2 leaves facility/THI/pen-condition undisclosed before purchase. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
