# Stage 7 — Daily management chores

**Verdict: mostly functional (source-verified); FF-F4.** Feed/water/clean chores and capacity binding live; no dedicated `pen_cleaning` id.

| Claim | Evidence | Source |
|---|---|---|
| `CARE_TASK_SPECS` feed/water/clean | source-verified | `care.ts:54-135` |
| Scheduler/Night via tick | source-verified | `labor-system.ts`, `livestock-detail-tick.ts` |
| Claim-once / observable due state | source-verified | care claim guards |
| `pen_cleaning` routine | **gap** | FF-F4 |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily management chores** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: FF-F4 leaves no dedicated `pen_cleaning` care id. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
