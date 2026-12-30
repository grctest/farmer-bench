# Gate 7 — Recoverable at real cost

Gate question: are hive, irrigation, N, reseed, re-cut, re-cool, cooler build/repair and cull
disposal reachable, bounded and charged once without free full-grade restoration?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_bees` hire/rent, `irrigate_field`, `apply_nutrient`, `plant_field` (replant), `harvest_field` (next window), `build_structure` `flower_cooler`, `repair_structure`, `manage_storage action=hold_flowers`, `hire_worker`, `buy_ppe`, `disposeFlowerLot` exit via `sell_direct`/`flower_cull` |
| Registration / availability predicate | phase `M/A/E`/`*` per tool; `build_structure` enum includes `flower_cooler` (`structures.ts:465`); `hold_flowers` in `MANAGE_STORAGE_ACTIONS` |
| Handler | `buildFlowerCoolerStructure` (`infrastructure-assets.ts`), `postFlowerCoolerOperatingCost`, `holdFlowers` (`storage.ts:1871`), `disposeFlowerLot` (`flower-enterprise.ts:695`), `postFlowerCutLabour` (`labor.ts`) |
| Engine mutation | hive/field pollination; soil water/nutrients; cooler structure + asset; lot `storageStructureId`/setpoints; inventory quantity removed on disposal; `ledger` |
| Scheduler / Night caller | nightly `advanceStoredCropQuality` decay (recovery cannot undo prior decay); nightly `postFlowerCoolerOperatingCost` (`market-system.ts:572`) |
| Persisted state | `structure` (`bunchCapacity`, `holdingTempC/RhPct`, `condition`), `infrastructure.assets` (`failed`), lot stamps, `ledger` |
| Observation / alert | `flower_cooler:...:COOLING_REQUIRED` clears after repair; `COOLER_FULL` clears after sale; `enablingTool` on refusal |
| Recovery action | exactly the paid actions listed; `disposeFlowerLot` cost 25 c/bunch |
| Buyer / disposal gate | recovered lot sells only at its persisted (possibly still decayed) grade; cull disposal is the only floor |
| Ledger / NAV settlement | cooler build posts 400,000 c once; operating energy+handling once per day via `onceKey`; `dispose_flower_lot` posts `losses`/`cash`; hive/irrigation/N/cut labour post real costs |
| Exact source symbols | `FLOWER_COOLER_BUILD_SPEC` (`infrastructure-assets.ts:399`), `buildFlowerCoolerStructure` (`:735`), `flowerCoolingGate` (`:464`), `flowerLotHoldingFailed` (`:612`), `postFlowerCoolerOperatingCost` (`:835`), `flowerCoolerOperatingCostCents` (`:796`), `disposeFlowerLot` (`flower-enterprise.ts:695`), `postFlowerCutLabour` (`labor.ts:249`) |
| Evidence class | `source-verified`; catalog magnitudes `committed-artifact` |

## Cost and boundedness

| Recovery | Real cost | Bounded / once-only | Residual damage |
|---|---|---|---|
| Hire/rent hive | pollination fee/contract (`pollinationOfferFeeCentsPerHive`) | per contract/hive | earlier unpollinated days still lost; grade channel missing (F-03) |
| Irrigation | pumping electricity + water right | per order (≤100 mm) | earlier water stress persists |
| Nitrogen | input cost + application | per order | earlier N stress persists |
| Reseed / replant | seed + machine + labour; seedbed gate | per plant order | lost season; no retroactive cut |
| Re-cut | labour + PPE (`cut_gloves`) via `postFlowerCutLabour` | one posting per field/cut key (`flowerCutPostingKey`) | prior damaged grade; F-06 carries damage |
| Build cooler | 400,000 c + 24 owner hours | duplicate build refused; recorded sale basis capped at cost (`structureRecordedSaleBasisCents`) | no restore of lost vase life |
| Repair cooler | repair cost (structure/asset) | once per repair | no restore of lost grade |
| Re-cool (`hold_flowers`) | no direct fee, cooler capacity gate | same-cooler re-entry skips capacity check (`alreadyHeld`), different cooler checks capacity | only prevents future decay |
| Cooler energy | 1,485 c energy + 225 c handling per night at 3.5 °C / 92.5 % RH | one ledger posting per structure/day (`flowerCoolerOperatingOnceKey`) | charged even when empty (see gate 10) |
| Cull disposal | 25 c/bunch (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`) | removes only disposed quantity; no second charge on missing lot | no revenue |

## Anti-free-restoration proof

- `advanceFlowerQuality` is monotone down and `persistedFlowerSaleGrade` takes the **worst** of the
  lot label and snapshot — a re-cooled lot cannot regain a grade once lost.
- `flowerLotHoldingFailed` forces a failed-cooler lot to settle at `cull` regardless of any claim.
- Repairing the cooler flips `flowerLotHoldingFailed` back to false, but the lot's persisted
  `flowerQuality` still carries its decayed grade/vase life (`advanceFlowerQuality` never upgrades).
- Once-only guards: `flowerCoolerOperatingOnceKey`, `flowerCutPostingKey` (per field/cut/scope),
  `settleFloristDemand` onceKey, `disposeFlowerLot` consumption.

## Gaps

- **F-06**: stand damage not cleared on a non-final cut means a recovery cut still carries old hail/frost.
- **F-04**: no flower Sclerotinia protectant recovery window.
- **F-11**: provisional frost threshold not disclosed before recovery decisions.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Passes** for real-cost, once-only recovery; the remaining defects are missing
  Sclerotinia recovery (F-04) and stale damage carry (F-06).
