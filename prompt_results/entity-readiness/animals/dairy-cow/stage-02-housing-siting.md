# Stage 2 — Housing and siting (dairy cow, rerun3)

Verified current: 40-head cap enforced at purchase and tick; tank temperature/stall state persisted and read by welfare; no pre-purchase tank/stall brief. Verdict: mostly functional (DC-05).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 40-head cap | `livestock-constants.ts#HERD_HOUSING_CAPS.dairy_cow=40`; buy-side cap | source-verified | pass |
| Tank temp / stall state persisted | `dairy-operations.ts#milkAndBlock` reads tank state; `livestock-welfare.ts#herdWelfare` | source-verified | pass |
| Full dump at 9°C is a loss | `dairy-operations.ts`, `calibrated-livestock.ts#CALIBRATED_DAIRY` | source-verified | pass |
| Pre-purchase brief | buy-side brief (generic only) | source-verified | DC-05 |

## Full trace

- **Tool/action:** `buy_livestock(facilityId)`, `manage_livestock action:microclimate/shelter`, tank checks.
- **Handler:** validates facility capacity; unknown/full facility rejected before ledger.
- **Night:** `advanceHerdForTick` advances tank temp (+3°C/tick), stall cleanliness, welfare.
- **Persisted state:** `herd.tankTempC`, stall condition; invariants on stock.
- **Observation:** tank/stall alerts in `observe-alerts.ts` (after purchase).

## Findings / now-fixed

- DC-05 (Medium): no single pre-purchase bulk-tank/stall brief.
- Now-fixed: full tank dump is a real loss event, not a cosmetic notice.

## Renewal (current source, 2026-11-30)

**Stage 2 — Housing and siting (dairy cow, rerun3)** is **mostly functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: DC-05 leaves no pre-purchase bulk-tank/stall brief. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
