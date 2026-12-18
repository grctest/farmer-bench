# Stage 1 - Orientation

**Question:** do `buildObservation` and processing reads expose finishing lines, raw flower lots, output finished lots, inherited grades, shelf-life dates and the finished-good sale tool?

**Status: works, with a silent-default defect in the sale row.**

## Probe

No full-year probe. The orientation reads were exercised inside the fixed-seed dispatcher probes:

```sh
bun probes/flower-probe.ts        # SEED=1
bun probes/flower-probe2.ts
```

Seed `1`, `createRun({seed:'1'})`. Observed from `sell_product` in the first probe: the finished lot exists with `unit: kg`, `grade: "florist_a"`, `priceCentsPerKg: 4200`, and in the second probe `florist_c` settles at `3276` - so the inherited grade reaches the sale readout.

## Source symbols inspected

| Symbol | Live caller chain | What it does |
|---|---|---|
| `src/farmbench/engine/observe.ts#buildObservation` | provider loop / `get_observation` | Adds `valueAdded` only when `extendedSystems.valueAdded` exists (`observe.ts:4664-4670`). |
| `src/farmbench/engine/observe-views.ts#buildObservationTail` | `buildObservation` (`:5338`) | Calls `buildSalesObservationSlices`. |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | `buildObservationTail` | One row per inventory lot; finished lots get `basePriceCentsPerUnit` from `finishedGoodPriceCentsPerKg` (`:1280-1284`). |
| `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` | `buildObservation` | Publishes lines (capacity, used, yield, shelf life, register price, input aliases), batches (`shelfLifeDays`, `daysToExpiry`, `spoiled`), finished lots (`registerPriceCentsPerKg`, `estimatedRevenueCents`). |
| `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` | `buildObservationTail` (`observe-views.ts:5074`) | Expiry-deadline and spoilage alerts with `enablingTool: sell_direct`. |
| `src/farmbench/tools/registry.ts#availableToolsForState` | every dispatcher call | `sell_product` stays visible when processed inventory or value-added lines/batches exist (`:1059-1061`, `:1077`). |

## What works

- Lines, batches, shelf-life days remaining and finished lots are all in the observation once the value-added seam exists; the register price per finished lot is published.
- Raw flower lots appear in the generic `saleableLots` slice with quantity, unit and grade.
- `sell_product` is exposed to a flower-only farm after a line or a batch exists (probe: the finished-good sale was admitted without livestock).
- `get_value_added_status` is a phase-`*` read that publishes the full `PROCESSING_LINES` profile table even before a line is owned.

## What is broken / missing

1. **Silent default - the sale row names the wrong enabling tool and hides the grade haircut.** `buildSalesObservationSlices` hardcodes `enablingTool: 'sell_spot'` for every lot (`observe-views.ts:1363`), and forces `gradeDiscountRate = 0` when `finishedGoodPriceCentsPerKg` resolves (`:1285-1288`). For a finished flower good `sell_spot` cannot settle it (zero market quote, `spotQuoteForLot` returns an unsellable refusal), and a `florist_c` lot is shown at the full register quote even though the sale pays 78% (probe: 3,276 vs 4,200 c/kg).
2. **Silent default - the expiry alerts point at `sell_direct`, which cannot sell a finished flower good** (see stage 6). The batch alert (`observe-alerts.ts:2233`) and the process tool description (`tools/registry/value-added-processing.ts:116`) both say `sell_direct`.
3. **No finished-good sale slice.** Nothing in the observation names `sell_product` for a finished lot; the agent has to discover it from the tool list.
4. **`valueAddedObservation`'s `estimatedRevenueCents` is grade-blind** (`lot.quantity * registerPrice`, `observe-alerts.ts:2419`), so a cull/decayed bouquet is shown at a price it cannot receive.

## Fix

- In `buildSalesObservationSlices`, when `finishedGoodPriceCentsPerKg` resolves, publish the grade-adjusted price (`qualityAdjustedPriceCents`) and set `enablingTool` to `sell_product` (or `sell_direct` only after that outlet is fixed), not `sell_spot`.
- Add a `finishedGoods` slice with lot id, product, grade, days-to-expiry, expiry date and both outlets, derived from the same `finishedGoodSaleGate` settlement uses.
- Use the grade-adjusted price in `valueAddedObservation.estimatedRevenueCents` and in `get_value_added_status.finishedLots.expectedRevenueCents`.
