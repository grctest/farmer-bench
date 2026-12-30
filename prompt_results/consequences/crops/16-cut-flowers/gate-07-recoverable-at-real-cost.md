# Gate 7 — Recoverable at real cost

**Verdict: Partially functional** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `irrigate_field`, `fertilize_field`, `manage_bee`, `hold_flowers`, `build_structure`, `repair_structure`, `settle_florist_demand`, `sell_direct`, disposal via `disposeFlowerLot` |
| Registration / availability predicate | `hold_flowers` requires a serviceable cooler and remaining bunch capacity; `repair_structure` requires a failed/structure-damaged asset |
| Handler | `storage.ts#holdFlowers`, `infrastructure-assets.ts#buildFlowerCoolerStructure`, `flower-enterprise.ts#disposeFlowerLot`, `labor.ts#postFlowerCutLabour` |
| Engine mutation | Cooler build: `structures` + `infrastructure.assets`; operating: `utilities`/`storage` debit; repair: condition restored, cost posted; disposal: lot quantity consumed, `losses` debit |
| Scheduler / Night caller | `postFlowerCoolerOperatingCost` at `market-system.ts:572` (once per cooler-day) |
| Persisted state | `structures[].condition`, `infrastructure.assets[].failed`, `inventory[].quantity/storageStructureId`, `ledger.postings` |
| Observation / alert | `COOLING_REQUIRED` / `COOLER_FULL`; `repair_structure` enabling tool on the gate |
| Recovery action | See matrix below |
| Buyer / disposal gate | `settle_florist_demand` (`QUALITY_REFUSED`), `sell_direct` (`UNACCEPTED_GRADE`), `disposeFlowerLot` |
| Ledger / NAV settlement | Repair cost, cooler build 400,000 c, disposal 25 c/bunch, irrigation/fertiliser input costs |
| Exact source symbol | `FLOWER_COOLER_BUILD_SPEC` (`infrastructure-assets.ts:399`), `flowerCoolerOperatingCostCents` (`:796`), `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25` (`flower-enterprise.ts`) |
| Evidence class | `source-verified` |

## Recovery matrix

| Recovery | Reachable | Bounded / once-only | Charge | Residual damage |
|---|---|---|---|---|
| Irrigate after a dry spell | Yes (`irrigate_field`) | Per-order; water-rights volume | Water + labour | `cumulativeQuality` already lost is not restored |
| Fertilise N | Yes (`fertilize_field`) | Per-order, catalog rate | Input + application | Lost early growth not restored |
| Add a hive | Yes (bee placement) | Hive fee; per-plot capacity | `pollination_fee_cents_per_colony` | Prior missed bloom days not restored |
| Re-cool (`hold_flowers`) | Yes for an unheld/failed-cooler lot | One stamp; capacity-gated | None directly (operating cost 1,710 c/day) | `remainingVaseLifeDays` and grade decay are not reset; only the future rate improves |
| Repair cooler | Yes (`repair_structure`) | `repairCostCents = 0.15 × 400,000 = 60,000 c` | Cash | Prior warm nights persist; lot grade stays `cull` |
| Build cooler | Yes (`build_structure`) | 400,000 c once; duplicate id throws | Cash + 24 owner-hours | Cannot undo a prior missed cut |
| Re-cut after a missed cut | **No** | A cut is keyed to the window and the counter; a missed window cannot be re-booked at the old window's price | — | Lost bunches are permanently lost |
| Accept cull / dispose | Yes (`disposeFlowerLot`, `flower_cull`) | 25 c/bunch; idempotent after lot is gone (`NO_SUCH_LOT`) | Losses | Full grade not recoverable |

## Bounded-once proofs

- Cooler operating cost uses `flowerCoolerOperatingOnceKey =
  flower-cooler-operating:${structureId}:${yearIndex}:${day}` and skips a
  posting that already exists.
- Cut labour uses `flowerCutPostingKey(cropId, yearIndex, cut, scope)` and
  returns the existing posting on replay — a duplicate completion cannot post
  twice.
- `advanceStoredCropQuality` uses `lastFlowerDecayOrdinal` to prevent a second
  decay pass on the same day.
- `disposeFlowerLot` removes the quantity; a repeat call returns `NO_SUCH_LOT`.

## Gap

`hold_flowers` after a cooler failure cannot be used as recovery until the
structure is repaired, and the alert that reports the failure points back to
`hold_flowers` (F-13).
