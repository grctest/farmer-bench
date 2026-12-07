# Findings and fixes - Beet defoliator + lifter set

Severity-ranked; all locations from the current tree.

## BL3-01 - Sugar beet is not hard-gated on a co-op contract

- **Severity:** Medium
- **Location:** src/farmbench/engine/market-sale-paths.ts (655-657)
- **What the prompt claims:** Sugar beet is co-op-contract-only and the contract gate is enforced before lifting and settlement.
- **What the source does:** An unsigned sugar-beet lot settles at the published 0.8x spot fallback book factor rather than a hard no-contract refusal.
- **Why it matters:** The marketing gate is soft: the agent can lift and sell without a contract at a haircut, which the prompt describes as impossible.
- **Exact fix:** Enforce a signed contract before beet settlement (or lift), or document the 0.8x fallback as the intended behaviour.
- **Positive regression scenario:** An unsigned beet lot is refused with an enabling contract tool.
- **Negative regression scenario:** A signed lot settles at full value.

## BL3-02 - Full-store preflight covers bushel lots only, not root crops

- **Severity:** Medium
- **Location:** src/farmbench/engine/crop-completion-harvest.ts (451-485 BIN_FULL preflight); src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt (253)
- **What the prompt claims:** The clamp is the buffer and a full store blocks the pass with an actionable path.
- **What the source does:** The BIN_FULL preflight runs only when `expectedLotBushels !== null` and a bushel structure exists. Root (cwt/tons) lots produce null and are credited with no capacity check; `rootOccupancyCwt` is used only by the storage tools.
- **Why it matters:** A potato or beet lot can be harvested into a full root store, over-running capacity instead of queuing with a sell/build path.
- **Exact fix:** In `applyHarvestCompletion`, add a root-store capacity preflight using `rootOccupancyCwt` for cwt/short-ton lots.
- **Positive regression scenario:** A full clamp queues the harvest with a sell_product/build_structure notice.
- **Negative regression scenario:** A clamp with room accepts the lot normally.

## BL3-03 - Catalog working speed is null; 8 kph is a fallback, not a rating

- **Severity:** Low
- **Location:** src/farmbench/catalog/data/equipment.json (beet_defoliator_lifter); src/farmbench/engine/machinery.ts#travelSpeedKphFor (790), #FALLBACK_TRAVEL_SPEED_KMH (782)
- **What the prompt claims:** The prompt treats 8 kph travel as this machine's figure.
- **What the source does:** `working_speed_kph` is null for this row, so `travelSpeedKphFor` returns `FALLBACK_TRAVEL_SPEED_KMH = 8`.
- **Why it matters:** The 8 kph is a shared default; a future change to the fallback would silently move this machine's travel time.
- **Exact fix:** Publish `working_speed_kph` on the catalog row, or document that 8 kph is the fallback.
- **Positive regression scenario:** Changing the fallback does not change this machine's travel time.
- **Negative regression scenario:** The catalog value is used when present.

## BL3-04 - Cold-season wear multiplier is 4, not the documented 2

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181); src/farmbench/engine/machinery-system.ts createMachinerySystem wearFactor
- **What the prompt claims:** The prompt states a cold-season wearFactor of 2 against 0.5 in season.
- **What the source does:** The exported authority is `COLD_WEAR_MULTIPLIER = 4`, and the Night wear pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`.
- **Why it matters:** The documented wear model is wrong by 2x, so an agent reasoning about winter work underestimates condition loss.
- **Exact fix:** Correct the prompt/lat.md prose to 4, or lower `COLD_WEAR_MULTIPLIER` if 4 is unintended.
- **Positive regression scenario:** A documented cold-weather pass matches the applied multiplier.
- **Negative regression scenario:** n/a (shared constant).

## BL3-05 - Cold exposure has no hard six-night annual cap

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534); src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525)
- **What the prompt claims:** The prompt says exposure is capped at 8% per night and six nights per year.
- **What the source does:** The 8% per-night cap is real, but there is no six-night counter: loss is attenuated by `max(0.1, 1/(1 + exposureCount*0.25))` with a 10% floor, so exposure continues past six nights.
- **Why it matters:** The bound is softer than documented; an unstored unit keeps losing condition across a long freeze.
- **Exact fix:** Either add a six-night annual guard in `applyMachineColdExposure`, or update the prompt to describe the attenuating curve.
- **Positive regression scenario:** A seventh freezing night adds zero loss.
- **Negative regression scenario:** A laid-up machine takes zero loss on every night.
