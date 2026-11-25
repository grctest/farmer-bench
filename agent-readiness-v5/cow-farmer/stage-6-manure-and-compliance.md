# Stage 6 — Manure and compliance

## Intent

`lat.md/environmental-systems.md#Manure management`, `lat.md/environmental-systems.md#Manure application`, `lat.md/environmental-systems.md#Waste handling`, `lat.md/compliance-trade.md#Compliance filings`, and `prompts/02-cow-farmer.md` §3.6 require MMP applicability/fees, storage/haul/application, setbacks, winter bans, waste deadlines and agent-visible consequences.

## Surface trace

| Surface | Exposed | Reachable | Functional | Agent can discover/execute? |
|---|---|---|---|---|
| `get_mmp_status` | Yes | Yes | Partial | Reports exemption caused by a phantom swine facility |
| `file_report` MMP actions | Yes | No for cattle-only | No | Initial/annual filing cannot be reached at legal herd scale |
| `manage_manure register/status` | Yes | Yes | Yes | Storage facility volume and alerts are real |
| `manage_manure haul/sell` | Yes | Yes | Partial | Real cash/volume mutation; zero-distance export is exploitable |
| `manage_manure pile/turn/apply` | Yes | Yes | Partial | Compost cures/applies; costs/species profile are incomplete |
| `apply_manure` | Yes | Yes | Partial | Real nutrients/records; winter context is caller-controlled |
| Waste/deadstock deadlines | Observation + `husbandry_task dispose` | Yes | Partial | Works only for recorded deaths; discipline deaths are omitted |

## What works

- `manureManagementStatus` derives herd AU and combines it with configured facility capacity (`src/farmbench/engine/manure-management.ts:69`). Runtime seed-1 status reported 400 facility AU and 1.3 herd AU, with `max(400, 1.3) = 400` effective AU, below the 500-AU threshold.
- `manage_manure` registers priced pits/lagoons/stockpiles, fills them nightly, charges overflow, hauls volume, and cures compost (`src/farmbench/engine/manure-storage.ts:214`, `src/farmbench/engine/manure-storage.ts:290`, `src/farmbench/engine/manure-storage.ts:377`).
- `apply_manure` consumes accumulated herd manure, applies N/P/K, stores a validated record, and prices setback/winter/rain violations through reduced efficacy (`src/farmbench/tools/registry/manure.ts:175`).
- Storage alerts reach `buildObservation` (`src/farmbench/engine/observe-views.ts:1778`).
- Deadstock disposal and late fines are real when the death exists in movement history (`src/farmbench/tools/registry/animal-care.ts:343`).

## Broken or missing now

1. **H4 — the MMP regime is unreachable for a cattle-only farm.** Cattle caps are 40 dairy, 40 beef cow-calf and 60 feedlot (`src/farmbench/tools/livestock/registry-livestock-sales.ts:963`). Even all three together add at most 140 AU using `auPerHeadForSpecies`, far below 500. The opening 400-AU swine CFO is unrelated to the persona (`src/farmbench/engine/manure-management.ts:56`), so status remains `safo_exempt` at every legal cattle scale. `manage_manure register` writes the storage seam, not `compliance.manureFacilities`, and no public tool writes the latter.
2. **H11 — manure export is a positive-margin money loop.** `haulManure` charges freight from distance/loads but pays `kg × 1.2` cents on `sell` (`src/farmbench/engine/manure-storage.ts:402`). At `distanceKm: 0`, selling stored manure is pure profit. Daily generation is created from herd head independently of the herd manure ledger (`src/farmbench/engine/manure-storage.ts:264`). The sold volume is also retained as a new inventory lot with the same value (`src/farmbench/engine/manure-storage.ts:432`), double-crediting cash and inventory.
3. **M6 — winter/setback context is caller-controlled.** `apply_manure` accepts `animalUnitCapacity`, `snowCoverCm`, `groundFrozen`, and `emergencyDnrVariance` from tool arguments (`src/farmbench/tools/registry/manure.ts:284`, `src/farmbench/tools/registry/manure.ts:402`). A caller can omit calibrated context, understate AU/snow, or self-assert an emergency variance. Field distances/water class are also supplied rather than derived from spatial state.
4. **M6 — application labor, machinery and spreading cost are explicitly not modeled.** The tool returns `laborMachineryAndSpreadingCost: 'not_modeled'` (`src/farmbench/tools/registry/manure.ts:619`), and `manureHandlingEconomics` has no live caller. Nutrient application is therefore free except for violation effects.
5. **M6 — feedlot manure is overgenerated.** `calibratedSpecies` maps `feedlot` to `beef_cow_calf` (`src/farmbench/engine/manure-storage.ts:180`), producing 25 kg/head/day instead of the calibrated feedlot 20 kg (`src/farmbench/engine/calibrated-livestock.ts:50`). Housing capture share is ignored.
6. **M6 — compost application always uses the beef profile.** `applyFinishedCompost` hardcodes `speciesId: 'beef_cow_calf'` (`src/farmbench/engine/manure-storage.ts:576`), even for dairy manure, and compost turning has no cost or labor.
7. **H3 — deadstock deadlines miss discipline deaths.** Cold/wet `headLost` never enters movement history, so the disposal clock and observation cannot enforce the documented deadline.

## Exact fixes

- Add a public compliance-facility writer tied to real cattle housing/manure infrastructure, and derive MMP AU from actual facilities plus live herd AU. Do not let an unrelated starter swine facility mask cattle applicability. If the intended scenario is small-farm exempt, lower/document the threshold and still expose the exemption reason.
- Require nonzero haul distance or a priced loading/export cost; settle manure sales from a catalog buyer quote net of freight, handling and compliance cost. Generate storage volume from the same captured-manure ledger used by `apply_manure`.
- Derive winter context from state/weather: AU from `manureManagementStatus`, snow/frozen ground from weather/soil, variance from a recorded authorization. Derive setbacks from field spatial data.
- Route application through a costed work order or post `manureHandlingEconomics` costs; use the correct species profile for compost.
- Include all mortality sources in death movements before Night waste/compliance passes.

## Verdict

**Partial.** Physical storage, hauling, composting and nutrient application mutate state. The legal MMP loop is effectively absent for the narrow persona, winter compliance can be caller-evaded, and manure export can manufacture profit.
