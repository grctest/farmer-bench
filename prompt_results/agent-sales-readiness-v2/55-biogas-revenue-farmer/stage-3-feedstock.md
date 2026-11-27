# Stage 3 — Feedstock

Digestate now moves in state as a real inventory coproduct minted at settlement and consumed on application, so "routes manure into the digester" has a partial physical analogue. Biogas cash, however, remains flat and herd-independent, so herd size affects only the coproduct.

## What works

- `settleBiogasRevenue` computes `digestateKg = max(1, head × DIGESTATE_KG_PER_HEAD_PER_SEASON)` (10 kg/head) and `digestateValueCents = kg × DIGESTATE_VALUE_CENTS_PER_KG` (2c/kg), books `inventory` debit / `other_income` credit and appends an inventory lot with `productId: 'digestate'` (`src/farmbench/engine/diversified-enterprises.ts:267-273,943-979,985-995`). [[lat.md/environmental-systems#Manure storage and valorization]]
- `applyDigestate` consumes that lot through `consumeInventoryQuantity` and posts `fertilizer`/`inventory` for the consumed value (`:1046-1089`).
- `DigesterState` stores installed capital/revenue and a once-per-year stamp (`:228-236,1005`), so feedstock conversion is auditable per season.
- `get_enterprise_status` returns digester records, so an agent can see the enterprise after build (`src/farmbench/tools/registry/diversification.ts:337-341`).

## What is broken or missing for an AI agent

- **F-01:** there is no `feedstockKg` field on `DigesterState`, no daily manure transfer into the digester, and biogas cash is a fixed 1,000,000c regardless of head (`:943-962`). A larger herd increases only digestate, not the sale.
- No capacity bound ties manure to `structure.capacity = head` (`:906`), so the "feedstock" figure is recomputed from current head at settlement rather than accumulated.
- The digestate coproduct is booked at an arbitrary 2c/kg value with no catalog provenance.

## How to fix

1. Add a bounded annual feedstock store fed by `src/farmbench/engine/manure-storage.ts#dailyManureKg`, surface it in status/observation, and scale a capped share of biogas revenue by feedstock (or document the flat-payout design).
2. Source the digestate value from the catalog/calibration register.
3. Add a test that two herd sizes produce different biogas cash if feedstock scaling is intended.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:228-236,267-273,943-995,1046-1089`; `src/farmbench/tools/registry/diversification.ts:337-341`; [[lat.md/environmental-systems#Manure storage and valorization]] Probe unavailable (EIO), see F-10.
