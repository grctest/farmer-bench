# Observation warning before overflow

Covers `lat.md/environmental-systems.md#Manure management` (committed-artifact) against
source (source-verified).

## What the agent sees

- `manureAlerts` (`src/farmbench/engine/manure-storage.ts`) reports reconciliation variances,
  freeboard pressure and compost state, with an enabling tool for each.
- `get_waste_status` discloses the same due-day authority used by the Night sweep.
- The observation tail merges manure and waste alerts; `noticeEnablingTool`
  (`src/farmbench/engine/observe-alerts.ts`) maps manure-overflow, MMP-update,
  missed-collection, spill, notice-fine and waste-inspection codes to registered tools.
- `MANURE_PROVISIONAL_FREEBOARD_PCT` defines the level at which an overflow mark clears, so
  freeboard is a published operating band, not a hidden number.

## Timing

The freeboard band is the warning margin: a facility approaching capacity surfaces an alert
before the Night that posts the fine. The post-overflow notice then names the facility and the
fine is already in the ledger, so the agent can haul and clear the mark afterwards.

## Observed outcome

The agent is warned while hauling is still cheap; the overflow notice is not the first
signal.
