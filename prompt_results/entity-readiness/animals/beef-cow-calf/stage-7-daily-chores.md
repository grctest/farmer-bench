# Stage 7 — Daily and seasonal chores

**Verdict: fully functional (source-verified).** Feed/water/mineral/pasture-move chores and dehorn/castrate/tag routines are wired with capacity binding.

| Claim | Evidence | Source |
|---|---|---|
| Cow-calf routines | source-verified | `routine-husbandry.ts#dehorn/castrate/tag_id:36-70` (now-fixed) |
| `CARE_TASK_SPECS` feed/water/bedding | source-verified | `care.ts:54-135` |
| Scheduler/Night via detail tick | source-verified | `labor-system.ts`, `livestock-detail-tick.ts` |
| Claim-once / observable due state | source-verified | routine claim guards |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily and seasonal chores** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
