# Stages 1-4: identity/acquisition, capability, conditions, settings

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | none creates a dryer | n/a | n/a | n/a | n/a | `state.dryer?: DryerAssetState` (`types.ts:444,539-548`) | n/a | resale helpers only | `machinery.ts#dryerResaleValueCents` (1935) | source-verified |
| 1 Controller | `buy_automation` (action/assetKind/kind/linkedId) | automation | automation handler | automation asset | Night effects | automation state | profile | cost | `automation-profiles.ts:125`; `automation-effects.ts:586` | source-verified (presence) |
| 2 Capability | `manage_storage dry_batch` | storage domain | `storage.ts#dryBatch` (793) | dries lot, reprices | n/a | lot moisture/quantity/grade | `ALREADY_DRY`, `NON_GRAIN_LOT` | storage debit | `drying.ts#estimateDrying` (144) | source-verified |
| 2 Destination | `dry_batch structureId` | storage domain | `dryBatch` (914-948) | none on refusal | n/a | capacity / safe moisture | `UNSAFE_STORAGE` | none | `storage-logistics.ts#storageCapacityAvailable` (753) | source-verified |
| 3 Conditions | `dry_batch` | storage domain | `dryBatch` | heat share, shrink | n/a | `heatDamageApplied` stamp | grade `heat_damaged` | value haircut | `drying.ts#heatDamageShare` (1509) | source-verified |
| 4 Settings | `DryerState` fields | n/a | `resolveDryer` (371) | reads capacity/fuel | n/a | persisted dryer or provisional | ignoredArgs | n/a | `drying.ts#planDryerBatch` (713) | source-verified |
| 4 Aeration | `manage_storage aerate` | storage domain | `aerateStorage` (1226) | moisture toward equilibrium | n/a | `moisturePct` | n/a | utilities fan cost | `drying.ts#aerationEquilibriumMoisturePct` (809) | source-verified |

## Trace notes

**Stage 1 - identity and acquisition (not functional).** `DryerAssetState` is declared and
read (`storage.ts:849`, `machinery.ts:1935-1957`) but **no handler in the searched source
writes `state.dryer`**. The `grain_dryer_controller` automation is a profile/effect entry
(`automation-profiles.ts:125`, `automation-effects.ts:586`) with no dryer asset behind it.
An agent cannot acquire, build or configure a dryer; it can only use the provisional
profile.

**Stage 2 - capability and compatibility (functional).** `dryBatch` refuses non-bushel
lots (`NON_GRAIN_LOT`, `storage.ts:821-831`), already-dry lots (`ALREADY_DRY`,
883-894), and checks a named destination for capacity and safe moisture
(`UNSAFE_STORAGE`, 914-948). It requires a published grain-handling profile (838-848).

**Stage 3 - best/worst conditions (partial).** `estimateDrying` conserves dry matter:
`output = q * (100 - m) / (100 - t)` (`drying.ts:161-163`). Heat damage is realized above the applicable ceiling and stamps the lot once
(`drying.ts:1509-1551`; `storage.ts:905-981`). Aeration approaches `aerationEquilibriumMoisturePct`
from persisted weather (`drying.ts:809-846`, `storage-logistics.ts#storageAirForDay` 276-310).

**Stage 4 - settings and calibration (partial).** `resolveDryer` falls back to
`PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` and `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU`
when `state.dryer` is absent (`storage.ts:371-383`). Caller-supplied
`capacityBuPerHour`/`fuelLitresPerBu`/`dryingTempC` are echoed as `ignoredArgs`
(`storage.ts:866-872`), which is correct. The 0.018-0.022 calibration band exists in
`calibrated-livestock.ts` via `dryingFuelGalPerBuPerPoint` (`drying.ts:73,633-635`), but
with no persisted dryer the agent cannot inspect a per-asset calibration.
