# Stage 1 — Orientation: what an agent can see before it acts

## What the docs promise

- `lat.md/crop-operations.md` § *Value-added processing*: `PROCESSING_LINES` publishes cheese,
  butter, canning, freezing, curing, bouquet, wreath and dried-flower profiles; status publishes the
  static profiles, each batch's engine shelf life and spoilage share, and a `redirect: ['sell_direct']`
  hint for produce lines.
- `lat.md/tools.md` § *Observations*: the observation carries a bounded `valueAdded` view, and Night
  notices with deadlines are mirrored onto the deadline wall through
  `recordNightNotice` → `observe-alerts.ts#scheduledDeadline`.
- `lat.md/marketing-channels.md` § *Direct channels*: direct channels accept finished goods and a
  standing-scaled premium applies.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation` attaches
  `valueAdded: valueAddedObservation(...)` whenever `extendedSystems.valueAdded` exists
  (`observe.ts:4664-4671`).
- `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (`:2304-2449`) publishes:
  - `lines[]` with `capacityKgPerDay`, `usedTodayKg`, `remainingKg`, `yieldRatio`, `shelfLifeDays`,
    `salePriceCentsPerKg`, `inputProductId`, `inputAliases`, `capitalCents`;
  - `batches[]` with `ageDays`, `daysToExpiry`, `spoiled`, and the output lot's quantity, unit,
    value and grade;
  - `finishedLots[]` with `registerPriceCentsPerKg`, `estimatedRevenueCents`, `salvageValueCents`
    when spoiled, and the lot grade;
  - `lineCatalog[]` with every published profile field.
- `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` registers
  `build_processing_line` (`:85-107`), `process_value_added_batch` (`:108-176`),
  `get_value_added_status` (`:177-305`, phase `'*'`, read-only) and
  `dispose_expired_finished_good` (`:306-325`). Status publishes `profiles: PROCESSING_LINES`
  even before a line exists, so the catalog is discoverable on day 1.
- `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` (`:2229-2301`) raises a spoilage alert
  and per-batch pending-expiry alerts (`VALUE_ADDED_PENDING_EXPIRY_DAYS = 7`) with
  `enablingTool: 'sell_direct'`; `observe-views.ts:5074-5075` merges them into the alert list.
- `src/farmbench/engine/profit-opportunities.ts` publishes `value_added_line`
  (`build_processing_line`) and `value_added_batch` (`process_value_added_batch`) levers
  (`:33-43`, availability `:514-517`).

### Schema surface (`tools/input-schema-fallbacks.ts`)

- `VALUE_ADDED_HANDLER_ARG_KEYS` (`:237-242`) adds `packaged` to `process_value_added_batch` and
  `lotId`/`lot_id` to `dispose_expired_finished_good`.
- `COMMON_TOOL_ARG_KEYS` (`:1199-1348+`) already gives the sale and processing tools `lineId`,
  `batchId`, `lotId`/`inventoryLotId`, `product`/`productId`, `quantity`, `channel`, `action`,
  `packaged` (boolean table `:1466`), while `kind` reaches `build_processing_line` from the generated
  handler table (`:1088`, `fallbackArgKeysFor` `:1401`).
- `REJECTED_PRICE_ARG_KEYS` (`:752-762`) is the union of `IGNORED_SALE_PRICE_ARGS`,
  `FINISHED_GOOD_PRICE_ARGS` and the livestock price aliases, so no finished-good price alias is
  advertised; `PRICE_ARGS_USED_BY_TOOL` (`:783-793`) does not exempt any value-added tool.
- There is no schema field for a finished-good `shelfLifeRemainingDays` or a disposal
  `enablingTool`; those are result/observation-only. Conversely, `sell_product`'s schema inherits
  `lotId`/`lot_id` and `unit` from the shared migration vocabulary, but the finished-good branch
  reads neither and echoes neither (see [04-sale-tool.md](04-sale-tool.md)).

## What works

- Line yields, capacity, shelf life, register price, grades and remaining shelf life are all
  readable before and after a batch. The persona can "list the finished lot" through both
  `get_value_added_status` and the observation.
- Expiry and spoilage are visible ahead of time as alerts plus deadline-wall rows, and the status
  readout names `dispose_expired_finished_good` once a batch is spoiled.

## What is broken or missing for an AI agent

1. **The sale opportunity is squeezed out of the observation.** The sales projection is capped at
   `SALES_SLICE_LIMIT = 4` rows (`observe-views-slices.ts:41`) and then pruned to
   `SALES_SLICE_CHAR_BUDGET = 900` characters (`:48`, prune order `:51-69`). In the seed-1 probe the
   bounded observation kept only `credentials`; `saleableLots` was pruned entirely. Even unbounded,
   the four slots were taken by `L-001..L-004`, because finished lots are named `VAL-LOT-…` and sort
   last (`observe-views.ts:1261-1264`).
2. **When the row does appear, it points at the wrong tool.** `buildSalesObservationSlices` sets
   `enablingTool: 'sell_spot'` for every saleable lot (`observe-views.ts:1363`). For a finished lot
   the probe shows `netQuoteCentsPerUnit: 8500` but `spotQuoteCentsPerUnit: 0`, and `sell_spot`
   refuses with `INVALID_SALE: no current spot quote is available`
   (`markets-tool-sell-spot.ts:271-286`).
3. **No finished-good sale lever exists.** The opportunity catalog has build/process levers but no
   "sell finished good" lever (`profit-opportunities.ts:33-43`), so discovery points at production,
   not at the cash exit.
4. `finishedLots` in the observation does not carry `shelfLifeRemainingDays` (only the status tool
   and the separate `batches[]` rows do), so an agent must join two lists to see which lot expires.

## Fixes

- Add a dedicated finished-good slice (or reserve one saleable-lot slot) with
  `enablingTool: 'sell_product'` and `alternateEnablingTools: ['sell_direct']`; exclude
  `processed_*` lots from the generic spot slice.
- Add a `value_added_sale` profit opportunity available when a processed lot exists.
- Put `shelfLifeRemainingDays` and the spoilage block on each `finishedLots` row.
