# Stage 8 - Harvest timing: right, too early, too late

**Stage verdict: Fully functional (source-verified) on the whole-field path.**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The harvest window is Sep 20-Nov 15 with 75% root moisture and a 10-30 day clamp holding life under frost
protection. Too early means low sucrose, high tare and immature roots; too late means freeze injury, rot,
breakage and mud. The moisture helpers must be consumed where a root-grade path applies, sugar 11-21% and
tare 4-20% must be published before the agent books the lifter, and a forecast showing frost before
completion must change the decision, not just appear as a notice.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Harvest window | `catalog/data/crops/sugar_beet.json` (Sep 20-Nov 15) | source-verified |
| Clamp holding life | `catalog/data/grain-handling.json` sugar beet (240-720 h); `src/farmbench/engine/crop-quality.ts#rootHoldingDays` (20 d), `#sugarBeetStorability` (`curingDays`) | source-verified |
| No grain-moisture mispricing | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` returns null for non-grain/oilseed/hay/produce classes, so the grain ladder is skipped | source-verified |
| Moisture helpers live | `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `harvest.ts#drydownMoisture`, `#moistureDiscountCents` (settlement preview / elevator) | source-verified |
| Quality published pre-harvest | `getFieldStatus` `sugarBeetQuality` | source-verified |
| Frost gate changes the decision | `src/farmbench/engine/weather.ts#frostHarvestGate` called at harvest booking (`src/farmbench/tools/registry-work-order-harvest.ts`), requires an override for sugar beet | source-verified |
| Early / late quality | `crop-quality.ts#sugarBeetQuality` (`daysDelayed` raises tare and lowers sugar), `#sugarBeetStorability` | source-verified |

## End-to-end trace

- **Public tool/action:** `harvest_field` (requires `beet_defoliator_lifter`), `get_field_status`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; root-crop machine gate; frost override.
- **Handler:** `createHarvestWorkOrder` -> `applyHarvestCompletion`.
- **Engine mutation:** stand retired; lot minted (`t`, grade, `storageQuality` with sugar/tare/storability).
- **Scheduler/Night caller:** scheduler completion; agronomy Night clamp decay.
- **Persisted state/invariants:** lot quality, harvest report, plow marker.
- **Observation/alert:** sugar/tare projection, frost gate.
- **Ledger/NAV settlement:** harvest cost; lot value.

## Discrepancies

- **SGB-07 (Low):** the 10-30 day clamp window is averaged to 20 days.
- **SGB-06 (Low):** no bolting response.
