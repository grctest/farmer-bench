# Stage 5 — Traceability

The prompt asks whether `traceabilityComplete` is a gate on buyer acceptance or merely advisory. In current source it is a hard gate: `finishedGoodSaleBlock` returns `TRACEABILITY_INCOMPLETE` and the processed-product sale handler rejects with `RESIDUE_REJECTED`. v1 F-02 is resolved.

## What works

- `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:182`) checks lot lineage and has live callers in `src/farmbench/engine/value-added-processing.ts:269` (batch creation), `src/farmbench/tools/registry/markets.ts:142`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:372` and `src/farmbench/tools/registry/w3-read-tools.ts:410`. [[lat.md/compliance-trade#Food safety]]
- `finishedGoodSaleBlock` (`:213-224`) returns `WITHDRAWAL_ACTIVE` or `TRACEABILITY_INCOMPLETE` for residue-possible processed products; `traceabilityLotId` (`:226`) reports `UNTRACEABLE` otherwise.
- The processed-sale handler (`src/farmbench/tools/registry/markets.ts:135-145`) calls the gate and returns `{ ok: false, code: 'RESIDUE_REJECTED' }` before `sellSpotLot`, so no cash moves for an untraceable lot.
- `value-added-processing.ts:269` refuses to register a finished-good batch whose source lot is incomplete, so the gate is enforced upstream as well.

## What is broken or missing for an AI agent

- `traceabilityComplete` checks lineage, not PHI/mycotoxin flags; a traceable but PHI-downgraded lot passes this gate and relies on the grade path, so the two compliance channels are independent.
- The rejection code `RESIDUE_REJECTED` is used for both a withdrawal-active lot and an incomplete chain; an agent cannot tell which condition failed from the code alone.

## How to fix

- Return distinct codes (`TRACEABILITY_INCOMPLETE` vs `WITHDRAWAL_ACTIVE`) from the processed-sale handler and include the failing condition in `data`.
- Document the division of labour between traceability (identity gate) and grade downgrades (price penalty) in [[lat.md/compliance-trade#Food safety]].

## Evidence

Source-verified: `food-safety.ts:182,213-226`; `value-added-processing.ts:269`; `markets.ts:135-145`; `registry-livestock-sales.ts:372`; `w3-read-tools.ts:410`. Runtime probe unavailable (EIO), see folder README.
