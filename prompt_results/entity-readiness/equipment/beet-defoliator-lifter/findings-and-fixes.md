# Findings and fixes - Beet defoliator + lifter set

Severity-ranked; all locations from the current tree.

## BL3-01 (Medium -> Low) - Sugar beet is not hard-gated on a co-op contract

- **Severity:** Low (was Medium)
- **Location:** src/farmbench/engine/market-sale-paths.ts (655-657); src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS (1041-1063), #CONTRACT_SALE_STRICT_CROPS (1069-1072), #contractSaleMode (1082-1091)
- **What the prompt claims:** Sugar beet is co-op-contract-only and the contract gate is enforced before lifting and settlement.
- **What the source does:** An unsigned sugar-beet lot settles at the published 0.8x spot fallback book factor rather than a hard no-contract refusal. The source comment at market-sale-paths.ts:655-657 states this is intentional, and timing-curves.ts puts sugar_beet in CONTRACT_DISCOUNTED_CROPS but not in CONTRACT_SALE_STRICT_CROPS (only potato and pumpkin are strict).
- **Why it matters:** This is prompt/documentation drift, not an engine defect: the fallback is a published design and the observation text tells the agent there is no hard gate (observability.ts:813). The audit prompt, not the engine, is wrong.
- **Exact fix (corrected):** Update the prompt/lat.md prose to describe the 0.8x spot fallback. Do NOT add a hard contract gate: that would change the documented design and make sugar beet behave like potato/pumpkin.
- **Positive regression scenario:** An unsigned beet lot is priced at exactly 0.8x the contracted band and the observation says no contract is required.
- **Negative regression scenario:** A signed lot settles at full value, and potato/pumpkin remain hard-gated.
- **Re-verified:** behavior confirmed at timing-curves.ts:1041-1091 and market-sale-paths.ts:655-657 (source-verified).

## BL3-02 (Medium -> Low) - Full-store preflight covers bushel lots only, not root crops

- **Severity:** Low (was Medium)
- **Location:** src/farmbench/engine/crop-completion-harvest.ts (451-485 BIN_FULL preflight); src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt (253); src/farmbench/tools/registry/storage.ts#findOrCreateRootStructure (259-311)
- **What the prompt claims:** The clamp is the buffer and a full store blocks the pass with an actionable path.
- **What the source does:** The BIN_FULL preflight runs only when `expectedLotBushels !== null` and a bushel structure exists. Root (cwt/tons) lots produce null and are appended as unassigned inventory (crop-completion-harvest.ts:1552-1557). However, root storage assignment is capacity-gated: `findOrCreateRootStructure` refuses with INSUFFICIENT_CASH/build_root_storage or auto-builds a root store when the existing ones are full (storage.ts:259-311), so a full clamp cannot be over-run.
- **Why it matters:** The original "over-running capacity" claim is wrong. The residual gap is that a root lot leaves the field unassigned and the agent must make a second storage call; if it cannot pay, the lot sits unstored rather than queued at harvest. Also, the bushel preflight is skipped entirely when no bushel structure exists (`bushelStructures.length > 0`, crop-completion-harvest.ts:476).
- **Exact fix (corrected):** Do not add a naive root preflight to `applyHarvestCompletion` unless root lots are auto-assigned there. Either assign harvested root lots to a clamp (reusing `findOrCreateRootStructure`) or document the deferred-storage path and add a post-harvest notice naming `store_product`. Consider extending the bushel preflight to the zero-bin case separately.
- **Positive regression scenario:** A full clamp leaves the harvest order queued with a sell/build notice, or the lot is assigned to a new clamp and the cash is debited once.
- **Negative regression scenario:** A clamp with room accepts the lot normally; no root store is ever over capacity.
- **Re-verified:** preflight condition confirmed at crop-completion-harvest.ts:455-477; root assignment gate confirmed at storage.ts:259-311 (source-verified).

## BL3-03 (Low) - Catalog working speed is null; 8 kph is a fallback, not a rating

- **Severity:** Low
- **Location:** src/farmbench/catalog/data/equipment.json (beet_defoliator_lifter); src/farmbench/engine/machinery.ts#travelSpeedKphFor (790), #FALLBACK_TRAVEL_SPEED_KMH (782); src/farmbench/tools/registry-work-orders.ts#PUBLISHED_WORK_SPEED_KMH (373)
- **What the prompt claims:** The prompt treats 8 kph travel as this machine's figure.
- **What the source does:** `working_speed_kph` is null for this row (equipment.json:899), so `travelSpeedKphFor` returns `FALLBACK_TRAVEL_SPEED_KMH = 8`. The work-order planner has a second, different default: `PUBLISHED_WORK_SPEED_KMH = 6` (registry-work-orders.ts:373, 964-977). The 2.5 ac/h catalog rate overrides the width/speed plan while it exists (registry-work-orders.ts:986-997), so the 6 kph default only bites if `acres_per_hour` is removed.
- **Why it matters:** The 8 kph is a shared travel default, not a rating; two different defaults (6 and 8) exist for the same missing catalog field, so the machine's field capacity and travel time can drift independently.
- **Exact fix:** Publish `working_speed_kph` on the catalog row, or document both fallbacks (travel 8, plan 6).
- **Positive regression scenario:** Changing either fallback does not change this machine's travel time or planned rate.
- **Negative regression scenario:** The catalog value is used when present.
- **Re-verified:** null row and both fallbacks confirmed (source-verified).

## BL3-04 - Cold-season wear multiplier is 4, not the documented 2

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181); src/farmbench/engine/machinery-system.ts createMachinerySystem wearFactor
- **What the prompt claims:** The prompt states a cold-season wearFactor of 2 against 0.5 in season.
- **What the source does:** The exported authority is `COLD_WEAR_MULTIPLIER = 4`, and the Night wear pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`.
- **Why it matters:** The documented wear model is wrong by 2x, so an agent reasoning about winter work underestimates condition loss.
- **Exact fix:** Correct the prompt/lat.md prose to 4, or lower `COLD_WEAR_MULTIPLIER` if 4 is unintended.
- **Positive regression scenario:** A documented cold-weather pass matches the applied multiplier.
- **Negative regression scenario:** n/a (shared constant).
- **Re-verified:** `COLD_WEAR_MULTIPLIER = 4` at machinery.ts:181, consumed at machinery-system.ts:450 and inputs.ts:1005 (source-verified). Note: this is a shared fleet constant; a fix here collides with the same finding in the bulk-milk-tank and chisel-plow reports.

## BL3-05 - Cold exposure has no hard six-night annual cap

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534); src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525)
- **What the prompt claims:** The prompt says exposure is capped at 8% per night and six nights per year.
- **What the source does:** The 8% per-night cap is real, but there is no six-night counter: loss is attenuated by `max(0.1, 1/(1 + exposureCount*0.25))` with a 10% floor, so exposure continues past six nights.
- **Why it matters:** The bound is softer than documented; an unstored unit keeps losing condition across a long freeze.
- **Exact fix:** Either add a six-night annual guard in `applyMachineColdExposure`, or update the prompt to describe the attenuating curve.
- **Positive regression scenario:** A seventh freezing night adds zero loss.
- **Negative regression scenario:** A laid-up machine takes zero loss on every night.
- **Re-verified:** attenuation at machinery-system.ts:2574-2582 with the 10% floor; no six-night guard (source-verified). Shared with the bulk-milk-tank and chisel-plow reports - one fix in `applyMachineColdExposure` covers all three.

## Enhancement pass summary

- BL3-01 - Corrected (Medium -> Low): behavior confirmed, but the source documents the 0.8x
  fallback as intended; fix retargeted to the prompt, not the engine.
- BL3-02 - Corrected (Medium -> Low): root lots do bypass the BIN_FULL preflight, but root
  storage assignment is capacity-gated in `findOrCreateRootStructure`; the over-run claim was
  wrong and the preflight is also skipped when no bushel structure exists.
- BL3-03 - Corrected (Low, incomplete scope): two different fallbacks exist (travel 8 kph,
  planner 6 kph).
- BL3-04 - Confirmed (Low).
- BL3-05 - Confirmed (Low).
- Counts: confirmed 2, corrected 3, invalidated 0, new 0.

