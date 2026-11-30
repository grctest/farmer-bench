# Stage 10 — Byproducts and manure/calf (dairy cow, rerun3)

Verified current: 25 kg/day manure persisted with nutrients and setback/credit rules; calf is a real inventory animal with colostrum-dependent health; invariants catch negative/duplicate stock. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Manure 25 kg/day | `animals.json#dairy_cow.daily_manure_kg_per_head:25` | source-verified | pass |
| Nutrients / land return | `manure-management.ts`, `manure-application.ts`, `crop-nutrients.ts` | source-verified | pass |
| Calf as inventory + colostrum | `livestock-nutrition.ts#giveColostrum/#COLOSTRUM_WINDOW_DAYS`, cohort minting | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants`, `state/manure-invariants.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `apply_manure`, `manage_livestock action:colostrum`, calf collection.
- **Handler:** manure stocked with nutrients; crop credit applied once with setback.
- **Night:** manure accrues on herd; calf health depends on colostrum stamp.
- **Ledger:** manure/calf value in inventory; invariants reject duplicates.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure/calf (dairy cow, rerun3)** is **mostly functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: DC-07 keeps `headWeightedTankTempC` advisory with no live caller. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
