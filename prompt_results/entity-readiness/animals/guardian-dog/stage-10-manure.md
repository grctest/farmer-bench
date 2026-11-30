# Stage 10 — Byproducts and manure (guardian dog, rerun3)

Verified current: 0.5 kg/day manure is a persisted output of the 0.5 kg feed; mass balance holds; invariants catch negative/duplicate stock. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Manure rate | `animals.json#guardian_dog.daily_manure_kg_per_head:0.5` | source-verified | pass |
| Persisted stock / nutrients | `manure-management.ts`, `manure-storage.ts` | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants`, `state/manure-invariants.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `apply_manure` with setback and once-only credit rules.
- **Handler → Night:** feed in → manure stock out; no negative stock.
- **Ledger:** manure value in inventory; no fabricated dog product.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure (guardian dog, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
