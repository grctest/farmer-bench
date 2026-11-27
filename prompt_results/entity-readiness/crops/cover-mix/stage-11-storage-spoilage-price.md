# Stage 11 — Storage: no grain storage, residue by condition

Cover mixes do not enter a bin: there is no harvest moisture, no 13–15% target and no rot rate for grain. What must be modelled is surface residue and its decay; this stage verifies residue/biomass return is persisted while grain-spoilage helpers are not applied to a `cover_crop` lot.

## Persona question

Does terminating a mix leave decaying surface residue that changes N mineralisation and weed pressure, without storing a cover mix as grain?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| No `cover_mix` lot minted / bin entry | source-verified | `crop-completion.ts:767` (cover early-return before `harvestToInventory:1152`); `harvest.ts:418` | Pass (by early-return — CM-09 latent) |
| Residue persisted on termination | source-verified | `crop-operations.ts#applyCoverTermination:989-995` (`residueKgHa += biomass*0.6`, zero for stand); `intercropping.ts:389` (companion) | **Fail (CM-02)** |
| Residue decay clock applies to biomass return, not a lot | source-verified | `crop-quality.ts#advanceStoredCropQuality:465` operates on inventory lots (`agronomy.ts:1365`); no residue-decay clock for `field.residueKgHa` found | Fail (unmodeled) |
| Wet/incorporated residue changes N mineralisation / weed pressure | source-verified | `soil.ts#dailyNitrogenMineralizationKgHa`, `#advanceWeedSeedbank`; no cover-residue condition coupling | Partial (generic helpers) |
| `safeStorageMoisture`, `mycotoxinRiskIndex`, `binMixingSpoilageShare`, `siloHeatingRisk` not applied to `cover_crop` | source-verified | `drying.ts#safeStorageMoisture:68`, `#mycotoxinRiskIndex:565`; `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; no cover-crop storage profile consulted | Pass (no lot) |
| Grain-handling class `cover_crop` declared without a sale path | source-verified | `catalog/grain-handling.ts:26` | Pass |

## Full trace

- **Public tool/action + schema:** `manage_storage`/`store_root_crop` (`storage` domain), `manage_harvest` (`harvest-logistics`), `get_field_status` (residue read). None accept `cover_mix` as a grain store.
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`.
- **Handler:** storage tools operate on inventory lots; no cover-mix lot is created in standard. `applyCoverTermination` (`crop-operations.ts:963`) would write residue but biomass is zero.
- **Engine mutation:** `advanceStoredCropQuality` (`crop-quality.ts:465`) ages inventory lot quality nightly (`agronomy.ts:1365`); no equivalent nightly decay for field residue attributable to a cover mix.
- **Scheduler/Night caller:** `engine/tick.ts#runTick:80` night storage pass (`agronomy.ts:1365`); residue is not decayed there.
- **Persisted state + invariants:** `field.residueKgHa` bounded; `state/invariants.ts:89`; inventory lot invariants (`core/money.ts#assertNonNegativeInteger`).
- **Observation/alert:** `get_field_status` publishes `residueKgHa` but not a cover-residue condition or decay forecast.
- **Ledger/NAV settlement:** no storage cost or spoilage for a cover-mix lot (none exists); residue carries no NAV value.
- **Exact source symbols:** `crop-completion.ts:767,1152`; `harvest.ts:418`; `crop-operations.ts:963,989`; `intercropping.ts:389`; `crop-quality.ts:465`; `agronomy.ts:1365`; `drying.ts:68,565`; `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; `catalog/grain-handling.ts:26`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | No misleading grain-storage tool for cover_mix. |
| Reachable | Pass | N/A (no lot path). |
| Executed | Partial | Termination executes but deposits zero residue. |
| Effective | **Fail** | No biomass residue return or decay model (CM-02). |
| Observable/recoverable | Fail | No residue-condition/decay observation. |
| Settled/durable | Fail | Residue benefit absent. |
| Repeatable/economical | Fail | Nothing to decay or credit. |

## Stage verdict

- Technical support: **Partial / Not functional for residue** — grain-spoilage non-appliance correct; residue mechanics inert.
- Economic viability: **Not verifiable**.
