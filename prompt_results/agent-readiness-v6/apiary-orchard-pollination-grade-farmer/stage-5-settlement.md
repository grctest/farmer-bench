# Stage 5 — Settlement

**Scope:** the fruit lot grades and settles once at the state-derived value, the apiary fee pays once, and NAV holds both enterprises without a double credit.

Audit context: seed `apiary-orchard-audit-106`, ruleset `realism_v1`, default opening (`10_000_000`c cash, no apiary, no block), horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Mechanically sound where reachable; the strategy cannot reach the settlement stage.**

- The block harvest gate and lot-sale path are single-posting and state-derived (`harvestBlock` → `sellPerennialFruitLot`), and a fruit (or flower) lot cannot be settled twice. The resolved graded-lot NAV item is confirmed: `computeNav` is the single authority and includes `structures` (the block asset), `apiary` (colony values) and `inventory` (the lot) without double counting.
- The apiary fee posts once under `pollinationSettlementOnceKey` (and booking deposits under `pollinationDepositOnceKey`). For an internal contract (the farm's own field) the settlement is book-only and moves no cash, by design (BEE-C1).
- Reachability fails for the prompt's strategy: apple/grape/peach/cherry never reach `bearingAgeYears` in the 365-day horizon (F106-01), so `harvestBlock` returns `NOT_BEARING`; the block has no pollination contract path and no pollination input to its harvest (F106-03/F106-04); the spray-breach fee dock is generally gated off at settlement (F106-07) and never docks the fruit grade (F106-02).

## Gate evidence matrix

| Gate | Result | Evidence | Source (line) | Class |
|---|---|---|---|---|
| Exposed | pass | `harvest_perennial_block`, `sell_perennial_fruit`, `get_perennial_status`, `remove_perennial_block` are field_work tools; `manage_bees` and the apiary Night settlement are the apiary surface; `get_nav_breakdown` and `computeNav` are the scoring surface | `src/farmbench/tools/registry/perennial-blocks.ts:363`, `452`, `639`; `tools/livestock/apiary.ts:42`; `src/farmbench/engine/scoring.ts:1141` | source-verified |
| Reachable | **fail** | `harvestBlock` checks `age = clock.yearIndex - block.establishedYearIndex + 1 < profile.bearingAgeYears` → `NOT_BEARING`; apple 4, grape 3, peach 3, cherry 5, and only year 0 exists in a 365-day run. The sale requires a lot; no lot is created. | `perennial-blocks.ts:979-986`; `perennial-blocks.ts:112-200`; `core/calendar.ts:6` | source-verified |
| Executed | pass (annual/state) | `harvestBlock` once per field-year (`ALREADY_HARVESTED`), per-lot id, records yield history; `sellPerennialFruitLot` once per lot (removes inventory), refuses `sample` grade and lien-locked lots; apiary Night settlement posts once under once keys | `perennial-blocks.ts:961-1123`, `1124-1230`; `bees.ts:1938-2007`, `2072-2108`; `apiary-booking-fee.ts:74` | source-verified |
| Effective | **partial** | Block grade = `qualityFactor >= 0.85 ? 'US No. 1' : >=0.7 ? 'US No. 2' : 'sample'`; `qualityFactor` is `perennialBlockFactor` only (no pollination/spray). Lot value is `quantityLb * priceCentsPerLb * gradeFactor` (strawberry 50% provisional haircut). Apiary fee uses `feeFactor`; no pollination input from the block. | `perennial-blocks.ts:1013-1065`; `perennial-blocks.ts:1465-1518`; `bees.ts:1905-1960` | source-verified |
| Observable | pass | `get_perennial_status` publishes `yearsToBearing`, `bearsWithinHorizon`, `paybackBeyondHorizon`; `get_inventory` lists the fruit lot; `get_nav_breakdown` breaks out structures/apiary/inventory; `inspect_contracts` shows `settlementCents` and `bloomSpray` | `perennial-blocks.ts:1523-1720`; `tools/registry/perennial-blocks.ts:639-720`; `scoring.ts:1141` | source-verified |
| Settled & durable | pass | `computeNav` sums `structures`, `apiary`, `inventory`, `cash`; block asset is a `structures` entry with `resaleValueCents`; no block in `perennial` (only `cropStand` `valuation.kind === 'perennial'`); fruit lots are inventory at book value; sale posts cash/crop_sales and removes the lot; `assertStateInvariants` runs after `createRun` | `scoring.ts:884-905`, `1057-1085`; `perennial-blocks.ts:1124-1230`; `facade.ts` (createRun assert) | source-verified |
| Repeatable & economical | **fail** | No second cycle within the 365-day horizon for standard blocks; the single in-horizon profile (strawberry) has no pollination path; payback arithmetic shows apple/grape/peach/cherry cannot repay at all in-year | `perennial-blocks.ts:112-200`, `1648-1675` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `harvest_perennial_block {fieldId}` → `harvestBlock`; `sell_perennial_fruit {lotId}` → `sellPerennialFruitLot`; apiary Night settlement on the contract's `endDay`; `get_nav_breakdown` → `computeNav` |
| Registration & availability | `perennialBlockToolEntries` phase `M/A/E`; `manage_bees` phase `M/A/E`; `get_nav_breakdown` read-only |
| Dispatcher path | `validateToolArgs` → `normalizeToolArgKeys` → `invokeTool` → registry handler → engine function |
| Handler | `harvestBlock` (`perennial-blocks.ts:961`), `sellPerennialFruitLot` (`:1124`), `createApiarySystem` (`bees.ts:1153`), `computeNav` (`scoring.ts:1141`) |
| Engine mutation | `harvestBlock` adds the `FRUIT-<field>-<year>` lot, sets `lastPerennialHarvestYearIndex`, records yield history and consumption; `sellPerennialFruitLot` consumes the lot, posts cash debit / `crop_sales` credit; apiary settlement posts once-keyed fee; `computeNav` is a read |
| Scheduler / Night caller | Harvest is an explicit synchronous tool; apiary fee settles on the Night tick at `completedClock.day >= contract.endDay`; NAV is computed by scoring at snapshot/season end |
| Persisted state / invariants | `InventoryLotState` (`valueCents`, `grade`, `fruitSaleBasis: 'instant-sale'`), `FieldState.lastPerennialHarvestYearIndex`, `ApiaryPollinationContract.settlementCents`/`feeFactor`, `ledger`; `assertApiaryContracts` recomputes settlement from persisted kind/factor |
| Observation / alerts | `get_perennial_status` (bearing/payback), `get_inventory` (lot), `get_nav_breakdown` (structures/apiary/inventory), `inspect_contracts` (settlement) |
| Ledger / NAV | Fruit sale: cash/crop_sales; apiary fee: cash/custom_work (rent-out) or no cash (internal); NAV: `structures` (block structure), `apiary` (colonies), `inventory` (lot), `cash`; single authority `computeNav` |
| Exact source symbols | `harvestBlock`, `sellPerennialFruitLot`, `perennialBlockFactor`, `computeNav`, `scoreFarmRun`, `assertApiaryContracts`, `pollinationSettlementOnceKey` |
| Evidence class | source-verified; no runtime re-probe |

## Double-credit check

- The orchard block has no `cropStand`, so `cropAssetValues` (`scoring.ts:1580-1618`) skips it; its value is carried once in `structures` via `structureNavBasisCents` (`scoring.ts:458`) and `perennialBlockValueCents`.
- The apiary enterprise is carried once in `apiary` via `ApiaryState.valueCents`; honey grade adds one signed quality bucket (`environmentalQualityBreakdown`).
- A harvested fruit lot is carried in `inventory` at its `valueCents`; selling removes it and posts cash; no residual NAV.
- The apiary pollination fee is a cash/ledger item (rent-out) or book-only (internal), never a NAV asset duplicate. No double credit was found.

## Findings referenced

- F106-01 (Medium, confirmed open): no standard block bears in 365 days.
- F106-02 (Medium, confirmed open): spray breach does not dock fruit grade.
- F106-03 / F106-04 (Critical, new): no contract or pollination consumption for blocks.
- F106-07 (High, new): fee dock gated off at normal settlement.

