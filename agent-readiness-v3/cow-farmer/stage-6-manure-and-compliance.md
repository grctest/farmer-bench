# Stage 6 — Manure and compliance

## Intended behavior (design docs)

`lat.md/environmental-systems#Manure management` documents the 500-AU MMP threshold, initial/annual fees, and the calibrated permit/P-Index/soil-test cadences; `lat.md/environmental-systems#Manure application` documents setback and winter-ban rules; `lat.md/environmental-systems#Manure storage and valorization` documents `manage_manure` register/haul/apply; `lat.md/compliance-trade#Compliance filings` documents MMP deadline sweeps; `lat.md/engine/state/invariants-livestock.ts` is named by the prompt as validating herd state.

## What works now

- `manage_manure` is a real multi-action surface: `register` creates a priced pit/lagoon/stockpile, `status` reports fill, `haul`/`sell`, `pile`/`turn` compost, and `apply` routes finished compost through the soil-amendment path (`src/farmbench/tools/registry/manure-storage.ts:30-176`). The seed-1 probe registered `MF-TEST` (capacity 1,000,000 kg) and read it back with a `daysToFull` estimate.
- **MMP animal units now reflect the live herd (F17 substantially fixed).** `manureManagementStatus` computes `herdAnimalUnits` from `sum(head * auPerHeadForSpecies)` and uses `effectiveAnimalUnits = max(facilityCapacity, herdAnimalUnits)` to decide applicability and fees (`src/farmbench/engine/manure-management.ts:93-102`). Probe with 20 dairy cows reported `herdAnimalUnits:20.3`, `animalUnitCapacity:400`, `effectiveAnimalUnits:400`.
- `get_mmp_status` is exposed and returns the full fee/cadence/status payload including construction permit and P-Index fields; MMP deadline sweeping and filing penalties are implemented in `compliance-system.ts`/`compliance.ts` per `lat.md/compliance-trade`.
- Manure storage alerts feed observation via `manureAlerts` (`lat.md/environmental-systems#Manure storage and valorization`), and the state seam is validated by `assertManureStorageState`.

## What is broken / missing now

1. **F17 residual: the 500-AU threshold is unreachable for a cattle-only farm.** `MMP_ANIMAL_UNIT_THRESHOLD = 500` (`manure-management.ts:11`) but cattle head caps (dairy 40, feedlot 60, beef-cow-calf 40) and per-head AU factors cap herd AU near 100-140; the default facility capacity is 400. Probe with 20 dairy cows returned `classification:'safo_exempt', mmpRequired:false`. The MMP fee/permit path therefore cannot fire from cattle production alone — it needs a larger facility definition or a different threshold.
2. **F17 residual: MMP is absent from agent-facing observation.** `src/farmbench/engine/observe.ts#allAlerts` includes `manureAlerts` (storage fill) but no `manureManagementStatus` alert; the agent must call `get_mmp_status` proactively. There is no deadline alert for a due MMP annual fee.
3. **`manage_manure register` does not write `compliance.manureFacilities`.** It registers a *storage* facility in the manure-storage seam (`manure-storage.ts:38-62` -> `registerManureFacility` in `manure-storage.ts`), which is distinct from the facility instances `manureManagementStatus` reads (`manure-management.ts:73-88`). So registering a large pit cannot change MMP applicability; there is still no writer for the compliance facility list.
4. **Setback/winter-ban rules are engine helpers, not surfaced by the tool.** `manureSetbackCheck`/`manureWinterSpreadAssessment` (`src/farmbench/engine/manure-application.ts`) enforce the rules in `apply` settlement, but the `manage_manure apply` result does not report the assessed setback/ban reason in an agent-friendly form in the probe path.
5. **F19 residual (cross-stage):** movement certificates and standstill are checked by the depth `processor_delivery`/`auction` handlers (`registry-livestock-depth.ts:215,413`) but not by the primary `send_to_processing` or `sell_product` paths (stage 7).

## Exact fixes

- Either lower `MMP_ANIMAL_UNIT_THRESHOLD` to a level reachable by cattle head caps, or make `registerManureFacility` also write a compliance facility instance with a design-AU capacity so an agent can bring a large pit into MMP scope deliberately (F17).
- Add an MMP alert to `observe.ts#allAlerts` from `manureManagementStatus`, naming `get_mmp_status` and the annual-fee due day as `requires`/deadline (F17).
- Include setback distance and winter-ban disposition in the `manage_manure apply` result `data` so the agent learns why an application was limited.
- Apply `arrivalStandstill`/`issueMovementCertificate` to `send_to_processing` and `sellLivestockProduct` (F19).
