# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed seed `--seed 1`.

## Evidence classes

- `source-verified` — file/symbol present and live-caller chain traced in the current tree.
- `runtime-probed` — executed fixed-seed dispatcher probe in `probes-current/`.

## Source symbol anchors

| Anchor | Present | Exported | Live callers / notes |
|---|---|---|---|
| `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes | `buildProcessingLine`, `processValueAddedBatch`, `get_value_added_status`, observation, invariants |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | `markets.ts:185,1387`, `market-channels.ts:548`, `registry/value-added-processing.ts:259`, `observe-alerts.ts:2737`, `observe-views.ts:1633` |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | `markets.ts:201,255`, `market-channels.ts:916`, `community.ts:432`, `market-system.ts:1793` |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | `tools/registry/value-added-processing.ts:145` |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | yes | yes | `labor-system.ts:565` |
| `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood` | yes | yes | `tools/registry/value-added-processing.ts:336` |
| `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | yes | yes | `tools/registry/value-added-processing.ts:106` |
| `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` | yes | **no** (module-private helper) | Live caller `sell_product` at `markets.ts:1393`; not a standalone tool |
| `src/farmbench/tools/registry/markets.ts#sell_product` | yes | registered | `registry/markets.ts:1372`; finished-good branch at `:1387` |
| `src/farmbench/tools/registry/market-channels.ts#sell_direct` | yes | registered | Finished-good branch at `:548`, gate at `:916`, settlement at `:1293-1395` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `valueAdded` block at `observe.ts:6534-6538`; `sales` slice via `buildSalesObservationSlices` |
| `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | yes | yes | Five tools (build, process, status, dispose, decommission); registered in `registry.ts:164` |

## Docs checked

- `README.md`
- `lat.md/marketing-channels.md` — no finished-good section; direct channels cover the `sell_direct` path generically
- `lat.md/crops.md` — no value-added processing section; raw-lot entry points are documented
- `lat.md/compliance-trade.md` — shelf-life/food-safety gates; `finishedGoodSaleGate` is referenced from `lat.md/finance-night.md:61` and community-welfare
- `lat.md/crop-operations.md#Value-added processing` (lines 117-123) — the actual implemented doc for `PROCESSING_LINES`, `processValueAddedBatch`, `dispose_expired_finished_good`, `get_value_added_status`
- `lat.md/tool-catalog.md:80,167` — confirms `sell_product` settles `processed_*` at catalog-derived prices and `valueAddedToolEntries` is registered

## Runtime probe (`--seed 1`)

Script and transcript: [probes-current/probe-value-added.seed1.ts](probes-current/probe-value-added.seed1.ts), [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out). Additional transcripts: [probe-nav.seed1.out](probes-current/probe-nav.seed1.out) (NAV), [probe-grade.seed1.out](probes-current/probe-grade.seed1.out) (grade-blind pricing), [probe-obs.seed1.out](probes-current/probe-obs.seed1.out) (observation keys and opportunities).

| Probe | Result |
|---|---|
| Opening | cash 10,000,000 c; herd `H-001` (layer); `L-001..L-004`; no dairy herd |
| Availability | all five value-added tools, `sell_product` and `sell_direct` exposed in Morning |
| `build_processing_line { kind: "cheese" }` | `OK`, `VAL-cheese-0-1-1`, cash −9,000,000 c, structures 7, lines 1 |
| Raw input | synthetic 100 kg milk at 4,189 c (collect not possible: no dairy herd) |
| `process_value_added_batch` | `OK`, `VAL-BATCH-1`, 100 kg in → 11 kg out, cost 87,000 c, value 91,189 c, register 8,500 c/kg |
| `get_value_added_status` | `OK`, 1 line, 8 profiles, finished lot 8,500 c/kg, expected revenue 93,500 c, 60 days remaining |
| `buildObservation` | `valueAdded.finishedLots` present; `sales.saleableLots` = `["L-001"]` (finished lot dropped) |
| `sell_product` in date (caller price 999,999) | `OK`, 8,500 c/kg, 93,500 c cash, `ignoredArgs` echo, standing 50 → 52 |
| `sell_direct` in date (`direct_csa`) | `OK`, 9,435 c/kg, 20,757 c gross, 99 c labour, cash +20,658 c |
| Expired batch at day 63 | `sell_product` `EXPIRED_PRODUCT`, `sell_direct` `EXPIRED_PRODUCT`, cash delta 0 |
| Expired disposal pre-Night | `PRECONDITION_FAILED` (batch not yet `spoiled`) |
| Night write-down | `batch.spoiled: true`, value 91,189 → 36,476 c (60% share) |
| Dispose after Night | `OK`, writtenOff 36,476 c, disposal 2,500 c, cash −2,500 c, lot removed |
| Quarantined raw milk | process refused `UNSOUND_LOT` |
| Line economics | butter margin before raw input −57.5 c/kg; cheese +65 c/kg; all others positive |
| NAV (separate probe) | 22,137,700 c before and after line build; unchanged by processing |
| 20-tick timing | 29,452 ms total → 1,472.6 ms/tick → 1,460 ticks ≈ 35.8 min |

## Test suite snapshot (read-only check)

The focused value-added tests were run without modification:

`bun test tests/unit/engine/value-added-processing.test.ts tests/unit/tools/wave-a-value-added.test.ts tests/unit/processing-fixes-gates.test.ts`

Result: 17 pass, 5 fail. The failures are recorded in [findings-and-fixes.md](findings-and-fixes.md) as F-08/F-11 (invariant gap, stale direct-sale price expectation, missing `DUPLICATE_BATCH` guard expectation, stale tool-order list, and a `HARNESS_ERROR` in the unrelated graded-potato direct sale test).

## Pre-existing `probes/` note

The existing `probes/probe-value-added.seed1.ts` was left untouched. It decommissions the built line before processing, so its process step returns `NOT_FOUND`; it is not used for the runtime results above. The executed probe is `probes-current/probe-value-added.seed1.ts`.

No source, tests, catalogs, config or `lat.md/` files were modified by this audit.

## Implementation verification (2026-12-31)

Commands executed against the fixed tree (targeted only; no full-suite/build runs):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/value-added-processing.test.ts tests/unit/processing-fixes-idempotence.test.ts` | **17 pass, 0 fail** (incl. new "every published line clears variable cost and a raw-input floor" and "invariants reject malformed batches") |
| `bun test tests/unit/tools/wave-a-value-added.test.ts tests/unit/agent-sales-readiness-v2-value-added.test.ts` | **8 pass, 0 fail** (new regression file covers F-02/F-03/F-04/F-05/F-06/F-07/F-10) |
| `bun test tests/unit/processing-fixes-gates.test.ts` | **10 pass, 2 fail** — the two failures are the graded-potato direct-sale fixture (`UNIT_MISMATCH`: kg lot on a `cwt` channel), unrelated to this report |
| `bun test tests/unit/engine/outlet-parity-direct.test.ts` | **5 pass, 0 fail** (butter register quote now 14,985 on `direct_csa`) |
| `bun test tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` | **17 pass, 0 fail** (flower finished goods unchanged) |
| `bun run prompt_results/agent-sales-readiness-v2/41-value-added-goods-farmer/probes-current/probe-value-added.seed1.ts` | exit 0; transcript saved to `probes-current/probe-value-added.seed1.impl.out` |
| `bun run prompt_results/agent-sales-readiness-v2/41-value-added-goods-farmer/probes-current/probe-grade.seed1.ts` | exit 0; transcript saved to `probes-current/probe-grade.seed1.impl.out` |
| `bunx biome check <touched files>` | 0 errors, 11 pre-existing warnings (noShadow) |
| `lat check` | 272 pre-existing repo-wide errors; no new errors on the added `marketing-channels.md` / `crop-operations.md` / `crops.md` sections |

Fresh probe highlights (`probe-value-added.seed1.impl.out`):

- `PROBE process-batch`: `code: OK`, 100 kg in → 11 kg out, `costCents: 87000`, `outputValueCents: 91189`, `grade: artisan`, `ignoredArgs: ["grade","priceCentsPerKg"]`.
- `PROBE readouts`: `observationSaleableLotIds: ["VAL-LOT-…"]`, `observationFinishedLotVisible: true`, `finishedOnlyRow.basePriceCentsPerUnit: 8500`.
- `PROBE sell-product-in-date`: `OK`, `priceCentsPerKg: 8500`, `revenueCents: 93500`, `buyerStanding 50 → 52`, `ignoredArgs` echoes caller price args.
- `PROBE sell-direct-in-date`: `OK`, `priceCentsPerUnit: 9435`, `revenueCents: 20757`, `cashDelta: 20753`.
- `PROBE expired-path`: `expiredSellProductCode: EXPIRED_PRODUCT`, `expiredSellDirectCode: EXPIRED_PRODUCT`, `expiredDirectData.enablingTool: dispose_expired_finished_good`, `expiredDirectData.reason` present, `cashDeltaFromExpiredAttempts: 0`, `disposeBeforeNightCode: OK`.
- `PROBE quarantine`: `processCode: UNSOUND_LOT`.

`probe-grade.seed1.impl.out`: finished lot `grade: artisan` (was `sample`), `sellProduct` 8,500, `sellDirect` 9,435.

Line economics after recalibration (`PROCESSING_LINES`): cheese +65, butter +122.5, canning +420, freezing +825, curing +1,070, bouquet +2,804, wreath +1,645, dried_flowers +1,260 cents per input kg before raw input.

No golden/reference artifacts were regenerated.
