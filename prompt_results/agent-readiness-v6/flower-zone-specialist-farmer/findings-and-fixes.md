# Findings and fixes

## FZ-1 (High) — Zoned flower harvest bypasses the cooler holding gate

- **Where:** `src/farmbench/engine/crop-zones.ts#harvestZone` (flower branch at 1195-1380); `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (`flowerCoolingGate` at 1436-1475); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (435).
- **Why:** the whole-field path queues the harvest with `COOLING_REQUIRED` without a serviceable cooler; `harvestZone` mints flower lots without any cooler check or holding stamp.
- **Effect:** zoned flower harvest is legal where whole-field harvest is not, and the persisted lot lacks the holding record the cooler model expects. Zoned and whole-field parity fails.
- **Fix:** call the same cooling gate (or the shared no-cooler policy) in `harvestZone` and stamp the same holding fields on the lot.
- **Positive regression:** the same flower field yields the same cooling verdict and lot holding fields whether cut whole-field or per zone.
- **Negative regression:** a non-flower zone harvest is unchanged.

## FZ-2 (Medium) — `zoneStandPlanterParity` has no caller (prior ZO-04)

- **Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (576).
- **Why:** no production caller; the parity check is a pure helper.
- **Effect:** a zone stand can disagree with the planter's target population/depth/downforce with no refusal, so the "parity" is unenforced.
- **Fix:** call it in `validateZonePlant` or the planting completion for zoned stands, refusing or warning on mismatch.
- **Positive regression:** a mismatch zone returns a specific code.
- **Negative regression:** a matching zone plants.

## FZ-3 (Low) — Stale heat-branch note

- **Where:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (1717-1749); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (657, 666).
- **Why:** the prompt says the flower heat branch is missing; source routes both flower ids and defines both rules.
- **Fix:** update the note; keep a separate finding only if zone-level heat telemetry is missing.
- **Positive regression:** hot bloom lowers zone grade.
- **Negative regression:** neutral days do not.

## FZ-4 (Low) — Zoned flower lots share the `L-` prefix

- **Where:** `src/farmbench/engine/crop-zones.ts` (lot id at 1365); `src/farmbench/engine/crop-completion.ts` (1569).
- **Why:** whole-field flower lots are `FL-`; zoned ones are `L-...-<crop>-Y<n>[-cutN]`.
- **Effect:** no misrouting was found, but prefix-based consumers could later treat a zoned flower lot as grain.
- **Fix:** use `FL-` for zoned flower lots or document the crop id as the authority.
- **Positive regression:** all flower lots start with `FL-`.
- **Negative regression:** grain ids are unchanged.
