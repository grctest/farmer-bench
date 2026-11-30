# Stage 1 — Identity, catalog and acquisition (dairy cow, rerun3)

Verified current: `dairy_cow` is a distinct 200000¢/head species (6–40 head), with freestall/parlor housing and `sire-dairy-001` genetics reaching `selectionIndex`. Verdict: mostly functional (DC-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalog 200000¢/head, 6–40 | `animals.json#dairy_cow` (`purchase_price_cents_per_head:200000`, `units:'6-40'`) | source-verified | pass |
| Animal id set / load | `catalog/schemas.ts#ANIMAL_IDS`, `catalog/animals.ts#parseAnimalCatalog` | source-verified | pass |
| Buy/caps | `livestock-constants.ts#HERD_HOUSING_CAPS.dairy_cow=40`, `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified | pass |
| Genetics merit | `genetics.json` (`milk_lb:1200`, `fat_lb:45`, `protein_lb:38`) → `livestock-genetics.ts#selectionIndex` | source-verified | DC-04 (naming) |

## Full trace

- **Tool/action:** `buy_livestock(speciesId:'dairy_cow', head, facilityId)`.
- **Registration/availability:** single livestock tool; phase M/A/E; owner prerequisite.
- **Handler:** integer head, cap and facility checks; `postLedgerEntry` posts equipment/cash once.
- **Mutation/Night:** herd persisted; `advanceHerdForTick` advances lactation/gestation.
- **Observation/settlement:** `buildObservation` herd status; `scoreFarmRun` NAV.

## Findings / now-fixed

- DC-04 (Low): EPD fields are `_lb`-suffixed; brief wording is drift.
- No resolved findings in this stage; genetics values are live.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition (dairy cow, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
