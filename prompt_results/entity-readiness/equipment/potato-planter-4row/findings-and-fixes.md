# Findings and fixes - Potato planter (4-row)

Severity-ranked; all locations from the current tree.

## PP4-01 - Catalog working speed is null; 8 kph is a fallback, not a rating

- **Severity:** Low
- **Location:** src/farmbench/catalog/data/equipment.json (potato_planter_4row); src/farmbench/engine/machinery.ts#travelSpeedKphFor (790), #FALLBACK_TRAVEL_SPEED_KMH (782)
- **What the prompt claims:** The prompt treats 8 kph travel as this machine's figure.
- **What the source does:** `working_speed_kph` is null for this row, so `travelSpeedKphFor` returns `FALLBACK_TRAVEL_SPEED_KMH = 8`.
- **Why it matters:** The 8 kph is a shared default; a future change to the fallback would silently move this machine's travel time.
- **Exact fix:** Publish `working_speed_kph` on the catalog row, or document that 8 kph is the fallback.
- **Positive regression scenario:** Changing the fallback does not change this machine's travel time.
- **Negative regression scenario:** The catalog value is used when present.

Re-verified: `src/farmbench/catalog/data/equipment.json:845` (`"working_speed_kph": null`); `src/farmbench/engine/machinery.ts:790-801` (`travelSpeedKphFor` returns the fallback when the catalog speed is absent); `#FALLBACK_TRAVEL_SPEED_KMH` at `machinery.ts:782` (source-verified).

## PP4-02 - Published order rate is catalog ac/h; condition scaling is applied later in the scheduler

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery.ts#machineWorkRateFactor (374); src/farmbench/engine/scheduler/index.ts (1030)
- **What the prompt claims:** 3 ac/h capacity follows from width, speed and machineWorkRateFactor at order time.
- **What the source does:** The order estimate uses the catalog 3 ac/h; the persisted-condition factor is applied in the scheduler progress path, not in the order quote.
- **Why it matters:** An agent planning from the order estimate sees the un-degraded rate.
- **Exact fix:** Fold `machineWorkRateFactor` into the order capacity estimate, or disclose the split.
- **Positive regression scenario:** A condition-50 planter quotes a lower rate at order time.
- **Negative regression scenario:** A condition-100 planter quotes the catalog rate.

Re-verified: the order quote is built in `src/farmbench/tools/registry-work-orders.ts:986-997` (`catalogAcresPerHour` -> `areaRateAcH`), while condition scaling happens in `src/farmbench/engine/scheduler/index.ts:1028-1034` (`machineWorkRateFactor(machine.condition)`). The original location named only the scheduler half (source-verified).

Fix assessment: valid as written, but the quote path is shared by every work order: fold the factor only for the actually bound implement and keep zone-plan geometry unchanged, or every other entity's order quote moves too.

## PP4-03 - Cold-season wear multiplier is 4, not the documented 2

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181); src/farmbench/engine/machinery-system.ts createMachinerySystem wearFactor
- **What the prompt claims:** The prompt states a cold-season wearFactor of 2 against 0.5 in season.
- **What the source does:** The exported authority is `COLD_WEAR_MULTIPLIER = 4`, and the Night wear pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`.
- **Why it matters:** The documented wear model is wrong by 2x, so an agent reasoning about winter work underestimates condition loss.
- **Exact fix:** Correct the prompt/lat.md prose to 4, or lower `COLD_WEAR_MULTIPLIER` if 4 is unintended.
- **Positive regression scenario:** A documented cold-weather pass matches the applied multiplier.
- **Negative regression scenario:** n/a (shared constant).

Re-verified: `src/farmbench/engine/machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`); `src/farmbench/engine/machinery-system.ts:449-450` (`(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`) (source-verified). Same canonical issue as S60-04 (sprayer) and the shared cold-wear item in the roller report: fix the constant/prose once, not per entity.

## PP4-04 - Cold exposure has no hard six-night annual cap

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534); src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525)
- **What the prompt claims:** The prompt says exposure is capped at 8% per night and six nights per year.
- **What the source does:** The 8% per-night cap is real, but there is no six-night counter: loss is attenuated by `max(0.1, 1/(1 + exposureCount*0.25))` with a 10% floor, so exposure continues past six nights.
- **Why it matters:** The bound is softer than documented; an unstored unit keeps losing condition across a long freeze.
- **Exact fix:** Either add a six-night annual guard in `applyMachineColdExposure`, or update the prompt to describe the attenuating curve.
- **Positive regression scenario:** A seventh freezing night adds zero loss.
- **Negative regression scenario:** A laid-up machine takes zero loss on every night.

Re-verified: `src/farmbench/engine/machinery-system.ts:2574-2582` (`baseLoss * Math.max(0.1, 1 / (1 + exposureCount * 0.25))`, with `coldExposureCount` persisted at 2592); `src/farmbench/engine/machinery.ts:1525-1542` (per-night loss capped at 8) (source-verified). Same canonical issue as S60-04 and RL-03.

## PP4-05 - Night auto-lay-up debits 8,500 c per machine without an explicit request

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery-system.ts#applyMachineLayUp (2404, `automatic = true`)
- **What the prompt claims:** Lay-up is described as the agent's winter decision (the `lay_up_machine` tool).
- **What the source does:** With a covered shed present, the Night pass lays up every idle machine on the first freezing night and posts 8,500 c each, regardless of a `lay_up_machine` request.
- **Why it matters:** A cash debit the agent did not initiate is a material (if small) surprise; the tool and the automatic path overlap.
- **Exact fix:** Gate automatic lay-up on `machine.layUpRequested` (use the existing non-automatic branch), or disclose the automatic charge in the prompt.
- **Positive regression scenario:** No machine is laid up or charged until `lay_up_machine` is called.
- **Negative regression scenario:** An explicit call still posts exactly one 8,500 c line.

Re-verified: `src/farmbench/engine/machinery-system.ts:2404-2407` (`automatic = true`), `2457-2474` (8,500 c post per machine), `2475-2498` (laidUp stamp; `layUpRequested` cleared) (source-verified).

Fix assessment: valid; note the automatic path clears `layUpRequested` (2482), so even an explicit request made before the first freezing night is consumed by the automatic branch. Gating the automatic branch restores the tool as the only trigger. Collides with the same shared fix in every machinery report (roller NEW-01).

## Enhancement pass summary

Dispositions (all source-verified, no runtime probe):

- PP4-01: Confirmed - equipment.json:845; machinery.ts:782,790-801.
- PP4-02: Confirmed - registry-work-orders.ts:986-997; scheduler/index.ts:1028-1034 (order-quote site added).
- PP4-03: Confirmed - machinery.ts:181; machinery-system.ts:449-450 (shared canonical issue).
- PP4-04: Confirmed - machinery-system.ts:2574-2582; machinery.ts:1525-1542 (shared canonical issue).
- PP4-05: Confirmed - machinery-system.ts:2404-2407, 2457-2498 (shared canonical issue).
- Corrected: 0. Invalidated: 0. New: 0.
