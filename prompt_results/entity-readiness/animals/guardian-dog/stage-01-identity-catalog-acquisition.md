# Stage 1 — Identity, catalog and acquisition (guardian dog, rerun3)

Verified current: `guardian_dog` is a 40000¢/head working animal with no products, capped at 4; cost is capital, never revenue. Verdict: mostly functional (GD-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalog id/cost/no products | `animals.json#guardian_dog` (`purchase_price_cents_per_head:40000`, `products:[]`, `units:'0-4 working dogs'`) | source-verified | pass |
| Animal id set | `catalog/schemas.ts#ANIMAL_IDS` includes `'guardian_dog'` | source-verified | pass |
| 4-dog cap | `livestock-constants.ts#HERD_HOUSING_CAPS.guardian_dog=WORKING_DOG_CAP=4`; `registry-livestock-sales.ts` buy-side | source-verified | GD-03 |
| Working-animal flag persisted | `registry-livestock-sales.ts` buy handler persists working-animal identity and yard siting | source-verified | pass |

## Full trace

- **Tool/action:** `buy_livestock(speciesId:'guardian_dog', head)`.
- **Handler:** cap check returns `WORKING_DOG_LIMIT_EXCEEDED` for a 5th dog before ledger; posts equipment/cash once.
- **Mutation/Night:** herd persisted with working-animal identity; `predation.ts#assignedGuardianReduction` reads it.
- **Observation/settlement:** herd status in `buildObservation`; capital in NAV, never receivable.

## Findings / now-fixed

- GD-03 (Medium): cap of 4 exists; brief's "no cap" premise is stale.
- Now-fixed: 40000¢/head booked as capital only; no saleable asset minted.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition (guardian dog, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
