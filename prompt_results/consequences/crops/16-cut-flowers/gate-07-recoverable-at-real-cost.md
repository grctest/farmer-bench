# Gate 7 — Recoverable at real cost

**Gate verdict: Partially functional.** Paid recovery actions exist and are once-keyed, but recovery cannot restore grade for free, and several paths are mis-gated: zoned cuts bypass the crew/PPE prerequisite (F4) so there is nothing to recover there, whole-field lots do not need `hold_flowers` to get cold-chain preservation (F2), and the published cooler hint points to a tool that refuses flowers (F11).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `irrigate_field`, `fertilise_field`, `manage_bees action=place`, `manage_storage action=hold_flowers`, `build_structure structureKind=flower_cooler`, `repair_structure`, `settle_florist_demand`, `sell_direct channel=flower_cull`, `manage_storage action=...`/`harvest_field` (re-cut in a later window). |
| Registration / availability | `fieldWorkToolEntries` (irrigate/fertilize at 15–16.5), `apiaryToolEntries#manage_bees` 82, `storageToolEntries` 25/26.6, `structuresToolEntries` 46.7, `diversificationToolEntries` 136.6. |
| Handler | `applyIrrigateCompletion` (`water-rights.ts`), `applyFertilizerWorkOrder`/`applyLimeWorkOrder` (`crop-operations.ts`), `manageBeesPlace` (`registry-livestock-bees-actions.ts`), `holdFlowers` (`storage.ts:1758`), `buildFlowerCoolerStructure` (`infrastructure-assets.ts:578`), `disposeFlowerLot` (`flower-enterprise.ts:680`). |
| Engine mutation | Soil water/N, `apiarySeams`/contracts, `storageStructureId`+setpoints, new `structures[]`+asset, inventory removal, ledger postings. |
| Scheduler / Night caller | `postFlowerCutLabour` once per `${Y}:${crop}:${cut}:${scope}` (`labor.ts:253`); `postFlowerCoolerOperatingCost` once per day; recovery inputs delivered via `inputsToolEntries` `etaTick`. |
| Persisted state | Stand quality/water/N, `extendedSystems.flowerCutLabour.postings`, `structures[].condition`, lot `grade`/`storageQuality`, ledger postings. |
| Observation / alert | Cooler alerts, expiry notices, enterprise budget cost stack, field status, enabling tool hints (F11 caveat). |
| Recovery action | same as tools above. |
| Buyer / disposal gate | Cull-only `flower_cull` channel, `disposeFlowerLot` at 25 ¢/bunch, mass-path refusal. |
| Ledger / NAV | Cooler build `structures`/`cash` 400,000 ¢ (`:592-608`) + 24 owner hours; daily energy/handling `utilities`/`cash` (`:644-673`); disposal `losses`/`cash` 25 ¢/bunch (`:710-725`); labour debit once per cut. |
| Evidence | **source-verified**; **committed-artifact** for `lat.md/flowers.md:41-51`. |

## Recovery routes reconciled

| Failure | Paid action | Once-only stamp | Bounded gain | Residual damage |
|---|---|---|---|---|
| Skipped irrigation | `irrigate_field` | per-day irrigation event | raises future `waterQuality`; already-booked `cumulativeQuality` is not retroactively restored | past `qualityHistory` rows and grade remain |
| Skipped N | `fertilise_field` / `apply_manure` | soil pool mutation | `nutrientQuality` improves from next tick | past stress folded into stand quality |
| No hive | `manage_bees action=place` + paid pollination contract | `pollinationContract` seam, fee/deposit keys (`bees.ts`) | `pollinationFactor→biologicalYieldPerAcre` on whole fields only | grade unaffected (F6) |
| No cooler at cut | `build_structure structureKind=flower_cooler` | `buildFlowerCoolerStructure` rejects duplicate id/asset (`:584-591`) | `COOLING_REQUIRED` refusal clears; one 2,400-bunch cooler | capital 400,000 ¢ + operating cost not recovered |
| Unserviceable cooler | `repair_structure` | asset condition/repair posting | `flowerCoolingGate` returns ok; lots stamped to it no longer forced to cull | past decay/grade not restored |
| Warm-held lot | `manage_storage action=hold_flowers` | `storedYearIndex/storedDay` written once (`:1837-1842`), `alreadyHeld` skips capacity (`:1800`) | decay rate drops to ~1/day from 4.75/day | vase life already lost stays lost; cull cannot be regraded up |
| Cull / refused lot | `sell_direct channel=flower_cull` or `disposeFlowerLot` | lot removed; 25 ¢/bunch `losses` posting; missing lot → `NO_SUCH_LOT` | cash-free exit that mints nothing | lot gone, no premium |
| Missed cut | re-cut in a later in-window day | `flowerCutCycleForYear` gate + cut counter | can still earn a remaining planned cut | permanently lost cut never minted retroactively |

## Anti-free-recovery checks

- `holdFlowers` explicitly echoes caller `holdingTempC`, `temperatureC`, `holdingRhPct`, `relativeHumidityPct`, `grade`, `priceCents` in `ignoredArgs` (`storage.ts:1814-1821`); setpoints come from the cooler only.
- `disposeFlowerLot` validates lot existence, ornamental bunch unit, positive finite quantity ≤ on-hand, safe-integer cost, and posts exactly one balanced `losses`/`cash` entry (`:697-743`). `settledLotPriceCents` caps payable by the graded quote, so a booked value cannot mint premium cash (`market-sale-paths.ts:686-708`).
- `persistedFlowerSaleGrade` never upgrades a caller label (`:235-249`); `advanceFlowerQuality` only moves down the ladder (`:187-205`).
- **Exception (F2)**: whole-field harvest already writes 3.5 °C/92.5 % setpoints with no structure and no capacity charge, so the "pay to build/hold then preserve" trade is not enforced — the agent gets cold-chain preservation from a cooler it never occupied.
- **Exception (F4)**: zoned cuts fall back to a cash `labor`/`cash` posting when `postFlowerCutLabour` refuses (`crop-zone-commit.ts:718-751`), so the crew/PPE prerequisite is converted into a fee rather than a refused cut — recovery is "pay and proceed", not "hire and qualify".

## Per-entity verdict (gate 7)

| Entity | Recovery verdict |
|---|---|
| Crop | Irrigation/N/hive reachable and bounded; zone path ignores them (F1); pollination does not reach grade (F6). |
| Stand | Re-cut bounded by counter; zoned crew/PPE bypass (F4). |
| Bunch lot | Re-cool/dispose paid and once-only; whole-field free cold stamp (F2); broken hint (F11). |
| Florist outlet | Cull channel/disposal clean; demand-cap bypass via second outlet (F17). |
