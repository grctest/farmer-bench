# Gate 9 — Settled and durable

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for rollover). Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage` `hold_flowers`, `settle_florist_demand`, `sell_direct`, `build_structure`, `repair_structure`, `end_day`; snapshot/replay through the persistence surface. |
| Registration / availability predicate | `TOOL_REGISTRY` (`registry.ts:844`); phase gates. |
| Handler | `postFlowerCutLabour` (`labor.ts:253`), `postFlowerCoolerOperatingCost` (`infrastructure-assets.ts:683`), `settleFloristDemand` (`flower-enterprise.ts:470`), `disposeFlowerLot` (`:680`), `upsertHarvestSummary` (`harvest-summary.ts`), `postLedgerEntry` (`ledger.ts`). |
| Engine mutation | One labour posting per `cropId:yearIndex:cut[:scope]`, one cooler operating posting per structure/year/day, one settlement per year/crop/day, lot removal on disposal, one harvest summary per field/crop/year. |
| Scheduler / Night caller | Cut settlement (`scheduler/index.ts:1167`, `:2661`); cooler cost (`market-system.ts:551`); Night notices (`labor-system.ts:534`); day-365 normalisation (`crop-completion.ts:1880-1895`). |
| Persisted state | `flowerCutLabour.postings`, `flowerDemand.settlements`, ledger postings with `onceKey`, `harvestSummaries`, lot grades/values. |
| Observation / alert | `FLOWER_SETTLEMENT` notice (`flower-enterprise.ts:1028-1033`), enterprise budget posting ids (`:905-906`), NAV breakdown (`scoring.ts:771-773`). |
| Recovery action | None needed for a settled sale; disposal of leftovers. |
| Buyer / disposal gate | Persisted grade at every outlet (`flower-quality.ts:235-250`). |
| Ledger / NAV settlement | Balanced entries through `postLedgerEntry`; lot value removal; cash and `crop_sales`; disposal `losses`/`cash`; NAV reads lot values and growing crop. |
| Exact source symbol | `labor.ts#flowerCutPostingKey` (`:217-225`); `infrastructure-assets.ts#flowerCoolerOperatingOnceKey` (`:676-681`); `flower-enterprise.ts#settleFloristDemand` once-key (`:496-500`); `crop-zones.ts#assertFlowerCutRolloverReplay` (`:1137`). |
| Evidence class | source-verified. |

## Once-only settlement (pass)

- **Cut labour** dedupes by the persisted posting key and returns the existing posting instead of charging again (`labor.ts:269-276`); a zoned cut scopes the key by `field:zone` so two zones cannot dedupe into one (`:217-225`, `crop-zone-commit.ts:709-716`).
- **Cooler operating cost** carries a `onceKey` per structure/year/day and skips when the ledger already has it (`infrastructure-assets.ts:676-717`).
- **Florist settlement** is blocked by the `${yearIndex}:${cropId}:${day}` once-key (`flower-enterprise.ts:496-500`); a retry returns `ALREADY_SETTLED` with no state change (`:494`).
- **Disposal** removes the lot through the pro-rating consumer (`storage-logistics.ts:873-917`), so a second caller gets `NO_SUCH_LOT` with no second charge (`flower-enterprise.ts:697-698`).
- **Harvest summary** uses `fieldId:cropId:yearIndex` so repeat cuts aggregate instead of appending twins (`harvest-summary.ts#upsertHarvestSummary`, `crop-completion.ts:1662-1683`).
- **Duplicate cut completion is bounded.** The zone stand resets after a non-final cut (`crop-zones.ts:1451-1474`), so a replayed completion fails `flowerStandHarvestReady`/`ZONE_NOT_MATURE` before minting; the final cut removes the stand (`:1476-1479`).
- **Rollover replay** is pinned by `assertFlowerCutRolloverReplay` in the zoned cut path (`crop-zones.ts:1137-1180`, called `:1276-1283`).

## Durability defects

1. **NAV double count survives settlement.** On a partial florist sale the leftover lot keeps the original `valueCents` (`flower-enterprise.ts:588-613`) while the sale's cash is posted. The next Night does not reduce it (a cull lot's grade cannot fall further, so `keep` = 1, `crop-quality.ts:1339-1362`), and `computeNav` sums lot `valueCents` (`scoring.ts:771-773`), so the overstatement persists to snapshots, replay and the final score unless the lot is sold or disposed. See F5.
2. **Year rollover renews the cut counter and the growing-crop mark.** `flowerCutCycleForYear` resets the counter (`phenology.ts:381-393`) at the day-365 Night, and `growingCropValueCents` then multiplies by a full `expectedCutsPerYear` (`crop-valuation.ts:61-66`), so the final NAV of a surviving one-year stand is not the remaining-season value. Demand settlements, cull grade and rotation history themselves persist correctly. See F13.
3. **The rollover snapshot helper is not wired.** `flowerDemandRolloverSnapshot` (`flower-enterprise.ts:765-790`) has no production caller, so there is no live assertion on demand-settlement keys across a rollover; durability rests on retained state, not on this helper.

## Verdict

**Partially functional.** Each money posting is once-only and keyed, and cut/settlement/disposal cannot double-post on retry. The partially settled lot double-counts value into NAV, and the day-365 counter renewal inflates the final growing-crop mark.
