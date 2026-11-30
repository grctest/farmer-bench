# Stage 9 — When to sell or cull, and price by grade (swine, rerun3)

Verified current: one sale gate covers spot/processor/contract outlets, withdrawal/quarantine/standstill animals are blocked, and `cullClassForHerd` grades aged sows at the 900-day lifespan. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Single gate on all outlets | `livestock-sale-gate.ts#livestockSaleGate` called from `registry-livestock-sales.ts`, `registry-livestock-depth.ts`, markets tools | source-verified | pass |
| Withdrawal/quarantine/standstill blocks | `livestockSaleGate` codes `WITHDRAWAL_BLOCK`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK` | source-verified | pass |
| Cull classes / aged sow | `livestock-cohorts.ts#cullClassForHerd` (`aged_sow`, `prime`; 900-day lifespan; 0.4 replacement floor) | source-verified | pass |
| Grade/paid distinctly | `cullSettlementCents`, `livestock-processing.ts` grade curves | source-verified | pass |
| Buyer cannot override | no price/grade input accepted at sale | source-verified | pass |

## Full trace

- **Tool/action:** `sell_product`, `sell_direct`, `send_to_processing`.
- **Handler:** all route through `livestockSaleGate`; state-derived grade/weight/price.
- **Ledger/NAV:** single settlement; `assertStateInvariants` rejects double sale.
- **Observation:** gate rejection codes name the enabling tool.

## Findings / now-fixed

- No current finding. Now-fixed: aged-sow cull branch and uniform gate confirmed at source.

## Renewal (current source, 2026-11-30)

**Stage 9 — When to sell or cull, and price by grade (swine, rerun3)** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`. Mostly functional: SW-05 is wean-weight wording drift. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
