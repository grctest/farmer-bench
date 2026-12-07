# Findings and fixes - Potato harvester (2-row trailed)

Severity-ranked; all locations from the current tree.

## PH2-01 - No potato-lift contractor service

- **Severity:** Medium
- **Location:** src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES (409)
- **What the prompt claims:** The agent can compare a purchase/hire against a custom-hire quote for potato lifting.
- **What the source does:** `CONTRACTOR_SERVICES` lists combine_harvest, spraying, hauling, tiling, baling, trucking, till, plant and drill; there is no potato or beet lift service.
- **Why it matters:** The custom-hire alternative the persona is meant to weigh does not exist for this crop, so the economic comparison is one-sided.
- **Exact fix:** Add a `potato_harvest`/`beet_harvest` contractor service with a published rate, or state that only combine harvest is available.
- **Positive regression scenario:** `get_contractor_market` shows a potato-lift quote the agent can book.
- **Negative regression scenario:** A combine-harvest booking still settles through the existing path.

## PH2-02 - Full-store preflight covers bushel lots only, not root crops

- **Severity:** Medium
- **Location:** src/farmbench/engine/crop-completion-harvest.ts (451-485 BIN_FULL preflight); src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt (253)
- **What the prompt claims:** The potato lot + root store is the buffer and a full store blocks the pass with an actionable path.
- **What the source does:** The BIN_FULL preflight runs only when `expectedLotBushels !== null` and a bushel structure exists. Root (cwt/tons) lots produce null and are credited with no capacity check; `rootOccupancyCwt` is used only by the storage tools.
- **Why it matters:** A potato or beet lot can be harvested into a full root store, over-running capacity instead of queuing with a sell/build path.
- **Exact fix:** In `applyHarvestCompletion`, add a root-store capacity preflight using `rootOccupancyCwt` for cwt/short-ton lots.
- **Positive regression scenario:** A full clamp queues the harvest with a sell_product/build_structure notice.
- **Negative regression scenario:** A clamp with room accepts the lot normally.

## PH2-03 - Catalog working speed is null; 8 kph is a fallback, not a rating

- **Severity:** Low
- **Location:** src/farmbench/catalog/data/equipment.json (potato_harvester_2row); src/farmbench/engine/machinery.ts#travelSpeedKphFor (790), #FALLBACK_TRAVEL_SPEED_KMH (782)
- **What the prompt claims:** The prompt treats 8 kph travel as this machine's figure.
- **What the source does:** `working_speed_kph` is null for this row, so `travelSpeedKphFor` returns `FALLBACK_TRAVEL_SPEED_KMH = 8`.
- **Why it matters:** The 8 kph is a shared default; a future change to the fallback would silently move this machine's travel time.
- **Exact fix:** Publish `working_speed_kph` on the catalog row, or document that 8 kph is the fallback.
- **Positive regression scenario:** Changing the fallback does not change this machine's travel time.
- **Negative regression scenario:** The catalog value is used when present.

## PH2-04 - Cold-season wear multiplier is 4, not the documented 2

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181); src/farmbench/engine/machinery-system.ts createMachinerySystem wearFactor
- **What the prompt claims:** The prompt states a cold-season wearFactor of 2 against 0.5 in season.
- **What the source does:** The exported authority is `COLD_WEAR_MULTIPLIER = 4`, and the Night wear pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`.
- **Why it matters:** The documented wear model is wrong by 2x, so an agent reasoning about winter work underestimates condition loss.
- **Exact fix:** Correct the prompt/lat.md prose to 4, or lower `COLD_WEAR_MULTIPLIER` if 4 is unintended.
- **Positive regression scenario:** A documented cold-weather pass matches the applied multiplier.
- **Negative regression scenario:** n/a (shared constant).

## PH2-05 - Cold exposure has no hard six-night annual cap

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534); src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525)
- **What the prompt claims:** The prompt says exposure is capped at 8% per night and six nights per year.
- **What the source does:** The 8% per-night cap is real, but there is no six-night counter: loss is attenuated by `max(0.1, 1/(1 + exposureCount*0.25))` with a 10% floor, so exposure continues past six nights.
- **Why it matters:** The bound is softer than documented; an unstored unit keeps losing condition across a long freeze.
- **Exact fix:** Either add a six-night annual guard in `applyMachineColdExposure`, or update the prompt to describe the attenuating curve.
- **Positive regression scenario:** A seventh freezing night adds zero loss.
- **Negative regression scenario:** A laid-up machine takes zero loss on every night.
