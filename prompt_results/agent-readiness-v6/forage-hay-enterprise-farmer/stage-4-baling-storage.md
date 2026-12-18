# Stage 4 — Baling and storage

**Persona/evidence header:** seed `'1'` (not dispatched), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Evidence: `source-verified` unless noted. Runtime behavior was **not re-probed**.

**Stage verdict: Partially functional.** Baling is a real settlement that mints one provenance lot plus one ordinary `hay` inventory lot with canonical, unique ids; maturity/salvage/wet-bale gates, capacity, storage cost and failed-bale recovery are all source-verified. Two defects reduce the stage: the silage branch of `baleForage` is unreachable, and Night spoilage reduces inventory without the matching ledger loss (F23-A).

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | **Fail** | `manage_forage` schema omits `operation`/`fieldId`/`storageId`; bale work order requires `kind:'forage_field'` from that tool (`registry-work-orders.ts:1140-1149`) |
| Reachable | Pass | `bale_forage` only via a windrow-backed `forage_field` plan; generic bale order refused with `ENABLING_TOOL_REQUIRED` |
| Executed | Pass (static) | `applyForageWorkOrderCompletion` → `baleForage` (`forage.ts:1369-1377`); failed bale requeued (`scheduler/index.ts:2632-2643`) |
| Effective | Pass (static) | provenance lot + `hay` inventory row minted; quantity/value from settled quality, moisture, cut delay, rain and baler condition |
| Observable / recoverable | Pass | `FORAGE_BALE_BLOCKED` notice names `nextStorage`/`enablingTool`; `manage_forage#status` lists lots |
| Settled / durable | **Partial** | storage cost posted once; spoilage quantity/value consumed with **no ledger loss** (F23-A); combustion loss does post |
| Repeatable / economical | Pass | one windrow → one bale; capacity refusal leaves the windrow intact for rescheduling |

## Evidence matrix

| Tool/action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_forage action=schedule operation=bale_forage storageId=barn` | single `manage_forage` entry | unmowed/non-baled windrow; acres must equal `windrow.cutAcres`; crop must match; storage id validated; generic order needs `forage_field` plan | `registry-work-order-forage.ts:124-224` → `createOperationWorkOrder` (`forage.ts:216-224`) | `baleForage` | `runScheduler` → `applyForageWorkOrderCompletion` (`forage.ts:1353-1413`) | `ForageLotRecord` + `inventory` kg row; `lotSequence+1`; one-to-one invariant (`invariants-extra.ts:1714-1731`) | `FORAGE_BALE_BLOCKED` notice; combustion-risk alert | storage cost `quantityKg × costCentsPerKg` posted to `storage`/`cash` | `src/farmbench/engine/forage.ts#baleForage:1001-1242` | `source-verified` |
| Night storage spoilage | no tool | active lots with held inventory | `advanceForageNight` lot loop | `consumeInventoryQuantity` reduces quantity and pro-rates value; lot `quantityKg`/`depleted`/`qualityPct` updated | `runNightDomainPasses` (`labor-system.ts:536`) | lot record + inventory row | combustion notice only on fire | **no spoilage ledger entry** (F23-A) | `src/farmbench/engine/forage.ts#advanceForageNight:795-906` | `source-verified` |
| NF4 combustion | n/a | wet bale with `combustionRiskPct > 0` | `advanceForageNight` | burns ≤20% in one night, consumes inventory, posts balanced `losses`/`inventory` | same Night pass | lot quantity, notice | `FORAGE_COMBUSTION` notice | balanced ledger entry (`forage.ts:855-874`) | `src/farmbench/engine/forage.ts#advanceForageNight:827-889` | `source-verified` |

## Complete trace

`baleForage` (`forage.ts:1001-1242`) first enforces gates: a windrow exists; moisture below the catalog severe threshold (`WET_BALING_SEVERE_MOISTURE_PCT`, 22% for alfalfa) or else `WET_BALING_COMBUSTION_RISK`; the windrow is `ready` or salvageable (`rainHits ≥ 2 || qualityPct ≤ 60`); storage id is one of `barn/field/bag/bunker`; active lot count < 24; field exists; and storage capacity is available from persisted non-depleted lots of that kind (`FORAGE_STORAGE_CAPACITY_KG` 60k/25k/35k/80k kg). A full store returns `STORAGE_FULL` with `requiredKg`, `availableKg`, an optional `nextStorage`, and `enablingTool: manage_forage` (or `action: sell_forage`), leaving the windrow intact.

Price and quantity are state-derived: `basePrice = 18` c/kg (catalog hay price), multiplied by settled quality (`windrow.qualityPct × qualityFactor`, where `qualityFactor` from `forageBaleQualityFactor` is `(0.75+0.25×condition)×(0.85+0.15×completed)` and a baler calibration loss), moisture factor (1 inside safe band, else 0.75), salvage factor (0.5), and `foragePriceFactor` (early-cut 1.08 decaying 0.015/day to a 0.75 floor, −15% if rained on). Quantity is `floor(acresToHectares(cutAcres) × cutYieldKgHa × 0.85 × windrowQualityFactor × (salvage ? 0.7 : 1))`. No caller-supplied economics enter.

**Dead silage branch (F23-09):** `productId` is chosen as `(windrow.cropId as string) === 'corn_silage' ? 'silage' : 'hay'` (`forage.ts:1140-1141`), but `windrow.cropId` can only be `alfalfa` or `cover_mix` (`FORAGE_CROPS:73-96`, `isForageCropId:102-104`), so the bale loop can only ever mint `hay`. `sell_forage` advertises `silage` (`markets.ts:708-715`), but silage lots are only reachable through the separate `manage_pasture action=cut forage=silage` path (`field-work.ts:1605-1658`), which mints no provenance forage lot and no `storageQuality`. An agent that reads "mow/rake/bale → sell hay or silage" cannot produce silage with `manage_forage`.

Canonical ids: `inventoryLotId = canonicalForageInventoryLotId(year, day, sequence)` and provenance `id = canonicalForageLotId(inventoryLotId)` (`forage.ts:1134-1139, 1170-1171`); the windrow is stamped `status:'baled'`, `lotSequence` increments, and `assertForageState` enforces unique lot ids and a one-to-one map from provenance lots to kg inventory rows (`invariants-extra.ts:1710-1731`). Storage cost is posted through `pay` to `storage`/`cash` (`forage.ts:1185-1192`, `386-406`).

Night storage exposure: `advanceForageNight` derives a daily loss from `FORAGE_STORAGE[storageId].monthlyLossPct`, ×1.6 if over 22% moisture, divides by 30, consumes that many kg through `consumeInventoryQuantity` (`forage.ts:820-822`) and lowers lot quality. `consumeInventoryQuantity` pro-rates `valueCents` but posts no ledger (`storage-logistics.ts:873-917`). The combustion branch immediately below does post a balanced `losses`/`inventory` entry (`forage.ts:852-874`), so the omission is an isolated inconsistency (F23-A). `crop-quality.ts#advanceCropQualityNight` skips quantity reduction for `nightlySpoilageOwned: true` lots (marker set at `forage.ts:1231`), so no other pass compensates.

## Regression scenarios

- **Positive:** bale a ready alfalfa windrow into `barn` → one provenance lot and one `hay` kg lot with the same canonical id, storage cost posted once, windrow `status:'baled'`; a second bale of the same windrow yields `NOT_FOUND`.
- **Negative:** fill the barn past 60,000 kg → `STORAGE_FULL` with a named `nextStorage`, no cash/inventory move, windrow still `ready`; a wet windrow ≥22% → `WET_BALING_COMBUSTION_RISK`; with lot `qualityPct` drifted down, a Night with `lossKg > 0` must (after the fix) post a `losses`/`inventory` ledger pair of `round(lossKg × valueCentsPerKg)` — today it posts none.
