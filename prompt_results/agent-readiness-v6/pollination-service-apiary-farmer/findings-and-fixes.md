# Findings and fixes - pollination-service-apiary-farmer

All findings are **source-verified** against current source (no runtime probe
authorized).

## Summary

Critical 0 - High 0 - Medium 0 - Low 1

| ID | Rank | Title |
|---|---|---|
| PS-01 | Low | Calendar-fallback contract reserves colonies but cannot record delivery |

## PS-01 (Low): calendar-fallback contract reserves colonies but cannot record delivery

- **Evidence:** source-verified. In
  `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`, an
  offer falls back to the catalog nectar season when no field stand produces a bloom
  window, and carries no `fieldId`. `manageApiaryContracts` stamps seams onto the
  field only `if (offer.fieldId !== undefined)`. Settlement delivery in
  `src/farmbench/engine/bees.ts#createApiarySystem` requires `seam?.fieldId` and a
  flowering stand, so a calendar-only contract can only settle at the booking-fee
  share (25%). Meanwhile `activePollinationContractColonyIds` excludes the reserved
  colonies from the honey pool during `[startDay, endDay]`.
- **Where:** `registry-apiary-contracts.ts#pollinationOffers` and
  `#manageApiaryContracts` (accept branch); `src/farmbench/engine/bees.ts`
  settlement delivery check.
- **Why:** the agent can reserve hives out of honey production for a contract that
  cannot earn the delivery fee unless it manually places a colony on a flowering
  field - a hidden prerequisite the offer never states.
- **Fix:** when a calendar-fallback offer is accepted, either require a `fieldId`
  argument (validated against a field with a stand) and stamp the seams, or return
  `FIELD_REQUIRED` with `enablingTool: 'manage_bees action=place'` and do not reserve
  colonies until a field is seamed; publish the delivery prerequisite in the offer.
- **Positive regression:** accepting a calendar offer with a field id stamps the
  seam, and `bloomOverlapDays` can become positive during the window.
- **Negative regression:** accepting without a field either refuses before reserving
  or settles exactly at the booking-fee share, and the honey-pool exclusion window
  matches the contract window.

## Prior findings re-checked (resolved)

- **F100-01 resolved:** rent-out settlement posts `cash` debit / `custom_work`
  credit and syncs cash; booking fee, `settlementDueDay` and `fieldId` seams exist
  (`src/farmbench/engine/bees.ts`, `registry-apiary-contracts.ts`).
- **F100-02 resolved in current source:** `cancel_contract` is in the
  `invokeApiaryTool` routing set (`src/farmbench/tools/livestock/apiary.ts`) and
  `manageApiaryContracts` implements cancellation with a once-keyed deposit refund
  and seam release. The prompt note is stale.
