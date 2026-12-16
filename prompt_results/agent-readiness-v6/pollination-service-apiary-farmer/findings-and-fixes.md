# Findings and fixes - pollination-service apiary

Resolved items in the prompt (F100-01 revenue direction, F100-02 cancellation) are not re-reported.

## PS-01 - Calendar-fallback contract reserves colonies without a field seam (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:502-517` - `fieldId` is stamped on the contract only when defined, and the seam loop does `if (offer.fieldId === undefined) continue;`. `activePollinationContractColonyIds` (`src/farmbench/engine/bees.ts:761-777`) still counts the contract's `colonyIds` as reserved.
- **Why:** colonies held by a contract with no field cannot be recorded as delivered, so the contract can only settle as a booking fee or stall until expiry.
- **Fix:** either refuse acceptance of an offer without `fieldId`, or derive the target field from the colony standing site and persist it; publish the field id on `inspect_contracts`.
- **Positive regression:** accepting a calendar-fallback offer records a field id and a delivery can be logged.
- **Negative regression:** an offer with an unresolvable field is refused before cash or colony reservation.

## ECO-100 - Pollination-only margin unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no pollination-only attempt; the mixed scripted reference is unprofitable on seeds 1-3.
- **Fix:** add a pollination-only driver/lens with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.
