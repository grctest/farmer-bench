# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` (32-73), `src/farmbench/tools/registry/diversification.ts#offer_agritourism` (148-186), `#get_enterprise_status`.

## What works

The offering table is a published closed set (`u_pick`, `farm_tours`, `school_visits`, `harvest_dinner`) with price per head, labour minutes, max heads, season window and standing delta. The status/offer tool returns the catalog and the engine's gates (`OUT_OF_SEASON`, `CAPACITY_EXCEEDED`, `INSURANCE_REQUIRED`) before any booking, and the observation surfaces the active event rows.

## What is broken

The status does not publish the remaining daily headcount/owner-hour capacity or the liability cover required for a given headcount before the call.

## Fix

Add `remainingHeadsToday`, `remainingOwnerHoursToday` and `requiredLiabilityCents` to the status result.
