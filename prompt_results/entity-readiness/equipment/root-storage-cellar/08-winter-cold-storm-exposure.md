# Stage 8 — Winter, cold and storm exposure

**Verdict: Partially functional**

## Claim under test

Frost, warm spells and floods reach the store from persisted weather; `applyStructureWeatherDamage` reduces condition and raises storm damage; `protectAssetsFromFlood` is a reachable mitigation for a low-lying cellar; a frost event without protection raises real tuber loss through the quality path; clamp frost protection is a real timed action; the event is observable and recoverable.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `protect_flood_assets` (operations domain, hand-written schema `assetId`/`payForSandbags`) and `manage_storage` (`protect_clamp` action) are provider-visible (`infrastructure.ts#infrastructureToolEntries:842–951`; `storage.ts#storageToolEntries:2394`). | source-verified |
| Reachable (flood) | `protect_flood_assets` validates ids against `state.structures`/machines/assets — a `ROOT-STORAGE-n` id is accepted; with no active flood it requires `payForSandbags: true` and returns `NO_FLOOD` with that enabling arg. One `SANDBAGGING_COST_CENTS` ledger line posts; `protectAssetsFromFlood` stamps `floodProtected`/`floodProtectedThroughDay/YIndex` (`infrastructure.ts:877–949`; `infrastructure-assets.ts#protectAssetsFromFlood:1670–1735`). | source-verified |
| Reachable (clamp frost) | `protectClampPaid` is a paid action: requires a root lot with `storability`, refuses `NON_ROOT_CROP`/`PRECONDITION_FAILED` (already protected), charges `PROTECT_CLAMP_COST_CENTS = 1,200` once (`storage` debit / `cash` credit), and applies `protectClampLot` (+0.1 storability to 0.95 cap, `clampCondition: 'protected'`) (`storage.ts#protectClampPaid:281–376`). | source-verified |
| Executed (storm) | Storm/structure-damage events call `applyStructureWeatherDamage`, reducing condition ≤40 points and accumulating `stormDamagePct`, writing resale down (`events.ts#createWeatherSystem:1177–1195`; `infrastructure-assets.ts#applyStructureWeatherDamage`). | source-verified |
| Executed (flood) | At Night, `applyFloodAssetExposure` reduces condition of unprotected structures, stamps flood damage once per event id, and clears a consumed protection stamp (`events.ts:1203+`; `infrastructure-assets.ts#applyFloodAssetExposure:1742–1919`). | source-verified |
| Executed (frost) | Night `applyRootFrostExposure` uses weather `tMinC` and `active` frost; subtracts real cwt/value, regrades, and emits a `ROOT_FROST_EXPOSURE` notice saying "re-clamp or sell before further loss"; a protected clamp is exempt (`crop-quality.ts#applyRootFrostExposure:483–535`; `agronomy.ts:2202–2209`). | source-verified |
| Observable | Observation shows `stormDamagePct`, `floodProtected`, `frostProtected`, `clampDays`, `clampHoldDays`, `storageLossPct` and the `ROOT_FROST_EXPOSURE` / `clamp-overrun` notices with enabling tools (`observe.ts#buildObservation:456–511`; `observe-views-slices.ts:149–154`). | source-verified |

## Defects / caveats

- **RC-COLD-FLOOD-FLAG (Low):** `COLD_STORE_FLOOD_DAMAGE_FACTOR` only applies to `coldStore === true` structures; built root cellars do not carry that flag, so the factor never softens their flood damage. The generic `protect_flood_assets` mitigation still works for them.
- **RC-SCHEMA-CLAMP (Medium, shared with stage 4):** `clampCondition: warm/wet/frozen` and `frostProtection` cannot be submitted through the dispatcher validation schema, so an agent cannot record an observed frozen clamp via `store_root_crop`. Protection is still reachable through the paid `protect_clamp` action, and frost damage is computed from weather regardless of the label.

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `applyStructureWeatherDamage` | storm condition/stormDamagePct | source-verified |
| `protectAssetsFromFlood`, `protect_flood_assets` | reachable flood mitigation | source-verified |
| `applyFloodAssetExposure`, `COLD_STORE_FLOOD_DAMAGE_FACTOR` | flood damage / cold-store factor | source-verified |
| `protectClampPaid`, `protectClampLot` | paid clamp frost protection | source-verified |
| `applyRootFrostExposure`, `rootFrostExposureLossPct` | real frost cwt loss + notice | source-verified |

Back to the [pack index](README.md).
