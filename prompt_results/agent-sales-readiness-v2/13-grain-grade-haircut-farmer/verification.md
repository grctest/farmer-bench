# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with fixed seed `1`.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | `spotQuoteForLot`, `sellSpotLot`, `sell_spot`, `settle_elevator`, forward contracts, specialty/direct paths |
| `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | yes | inside `settledLotPriceCents`; `marketing-contracts.ts:1415`; `registry/markets.ts:223` |
| `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes | identity alias to `grade-discounts.GRADE_DISCOUNTS`; read by `gradeDiscountRate` and observation `gradeDiscountResolution`/`gradeDiscountLadder` |
| `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` | yes | yes | yes | `logistics.ts:2027` (`settle_elevator` ticket line only) |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | `settle_elevator`; `elevatorSettlementCents` object overload; `get_elevator_matrix` |
| `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` vs `qualityAdjustedPriceCents` | yes | yes | yes | numeric disagreement in 24/63 probe cases |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | yes | yes | no (tool entry) | dispatcher `markets` domain, phase `E` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher `get_observation`; uses `buildSalesObservationSlices` |
| `src/farmbench/engine/elevator.ts#ticketGradeDiscountCents` | yes | yes | yes | **zero production callers** |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | yes | `storage.ts:1408`, `drying.ts`, `automation-effects.ts` |
| `src/farmbench/engine/crop-zones.ts#1438-1470` | yes | n/a | n/a | zone harvest book value; hard-coded `sample: 0.12`, `high moisture: 0.06` |

## `lat.md` references used

- `lat.md/events-markets.md#Markets and prices` — quote authority and `sell_spot`.
- `lat.md/enterprise-economics.md#Chains and sale paths` — `settledLotPriceCents`, `GRADE_DISCOUNTS`.
- `lat.md/crops.md#Crops and soil#Harvest grading and settlement` — grade formation, aging.
- `lat.md/marketing-channels.md#Marketing channels#Elevator and freight` — settlement ticket, `gradeDiscountFromPriceCents` wording (documentation mismatch noted).
- `lat.md/crop-operations.md#Crop operations#Hauling and storage` — `dry_batch` and grain handling.

## Runtime probe transcripts (fixed seed `1`)

All probes were run with `bun` against the current tree; the probe scripts live under `/tmp` and were not added to the repository.

### `bun /tmp/grade-probe.ts helpers`

- `GRADE_DISCOUNTS === CANONICAL_GRADE_DISCOUNTS`: `true`; `DEFAULT_GRADE_DISCOUNT: 0.05`.
- 63 checks, **24 disagreements**; examples: `US No. 2 @501×1000` residual +20c; `US No. 3 @837×1000` residual -150c; max observed residual 260c.

### `bun /tmp/grade-probe.ts orientation`

- `get_observation` code `OK`; sales keys `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator`.
- Rows (when reachable): US No. 1 → 460c, rate 0; US No. 2 → 451c, rate 0.02; sample → 391c, rate 0.15; high moisture → 405c, rate 0.12.
- `ORIENTATION_COUNTS`: budgeted 1 / unbudgeted 4 with 8 lots; injected grain lots were omitted until their ids sorted before `L-001`.
- `buyerTerms` null; pruned by the 900-char budget (source-verified).

### `bun /tmp/grade-probe.ts quote`

- US No. 1: price 460c, cash delta 458,850c.
- US No. 2: price 451c, cash delta 449,872c.
- sample: price 391c, cash delta 390,022c.
- high moisture: paid 966.25 bu, price 405c, drying 15,000c, cash delta 375,382c.
- Caller price: `VALIDATION_ERROR`, ignored args `["priceCentsPerUnit"]`; buyer override accepted but echoed in `ignoredArgs`, quote unchanged at 451c.

### `bun /tmp/grade-probe.ts ticket`

- US No. 1: gross 460,000, net/cash 460,000, reconciles.
- US No. 2: gross 460,200, `grade_discount` -9,200, net/cash 451,000, reconciles (true raw diff 9,000).
- US No. 3: gross 460,000, `grade_discount` -23,000, net/cash 437,000, reconciles.
- sample: gross 460,000, `grade_discount` -69,000, net/cash 391,000, reconciles.

### `bun /tmp/grade-probe.ts ticket-value-cap`

- Value 300,000c: payable 300/bu, printed gross 309,200, printed `grade_discount` 9,200, net 300,000 (true market diff 160,000).
- Value 440,000c: payable 440/bu, printed gross 449,200, printed `grade_discount` 9,200.
- Value 500,000/900,000c: payable 451/bu, printed gross 460,200, printed `grade_discount` 9,200.

### `bun /tmp/grade-probe.ts matrix-settle`

- `get_elevator_matrix` for US No. 2: `marketQuoteCentsPerBu 460`, `realizedPriceCentsPerBu 469`, `settlementCents 469000`, ticket gross only.
- `settle_elevator` same `dest`: `rawQuote 469`, `grade US No. 2`, `gradeDiscountCents 9380`, `price 460`, `settlementCents 460000`.
- Variance **+9,000c** (matrix overstates).

### `bun /tmp/grade-probe.ts bids`

- `manage_markets action:bid lotId`: price 451, bid 459, spread 8, `enablingTool: sell_spot`.
- `get_elevator_matrix`: raw quote 460 + 9 premium = 469; ignores grade.

### `bun /tmp/grade-probe.ts regrade`

- High moisture 17.5% → quote 405c; `dry_batch` to 14% → `US No. 2`; quote 451c; revenue 376,331 → 432,509 (+56,178c).
- `DRY_CASH`: dry batch cash delta -41,775c (`costCents 6,000` + `fuelCostCents 35,775`). Net gain ≈ +14,403c.

### `bun /tmp/short-year-probe.ts`

- 16 engine ticks (4 days): 44 s (~2.75 s/tick), spatial grid disabled, validation off.
- Lot persists US No. 1 and shrinks 1,000 → 988 bu.
- `advanceStoredCropQuality` at 60 days → US No. 2 (969 bu); at 120 days → US No. 3 (950 bu).
- Settlement of the 4-day lot: 988 bu × 471c = 465,348c cash delta.

## Blockers

- Full 365-day fixed-seed season not completed: 1,460 engine ticks ≈ 67 minutes at measured cost; through the dispatcher (~5 s/phase) it is ≈2 hours. `runScriptedFarmYear('1')` was started and aborted for this reason.
- No live model provider was called.

## Environment / configuration

- Seed: `1`.
- Probes used `createRun` from `src/farmbench/engine/facade.ts` and `createSession`/`invokeTool` from `src/farmbench/runner/dispatcher.ts`.
- No `src/`, test, catalog, config or `lat.md/` changes were made.


## Post-implementation verification (2026-12-30)

The sections above are the original 2026-12-28 audit evidence. Re-ran the probes and added regression tests after the fixes:

### Exact commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/sales-grade-haircut-readiness.test.ts tests/unit/engine/crop-zones.test.ts tests/unit/engine/p0-grain-quality-integrity.test.ts tests/unit/engine/finaleng-grade-discounts.test.ts` | **37 pass, 0 fail** |
| `bun test tests/unit/observation-completeness-sales.test.ts tests/unit/contractmarket-fixes-settlement-ticket.test.ts tests/unit/backlog-root-r26.test.ts tests/unit/engine/enh-slice-22.test.ts tests/unit/engine/wave4-observation-fixes.test.ts tests/unit/engine/crop-protection-harvest-settlement.test.ts tests/unit/w3-storage.test.ts` | **74 pass, 0 fail** |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | **17 pass, 1 fail** — the failure is the pre-existing unrelated "cull candidacy exposes class, months late and read quote" fixture (species/reason drift from another engine change); the sales-slice budget test passes |
| `bun /tmp/helpers-probe.ts` | 576 grade/price/quantity comparisons, **0 disagreements** between `gradeDiscountFromPriceCents` and the per-unit-rounded `qualityAdjustedPriceCents` |
| `bun /tmp/grade-probe7.ts` | `get_elevator_matrix` and `settle_elevator` match for US No. 1 (469000/469000), US No. 2 (460000/460000), sample (399000/399000) and high moisture (384061/384061) |
| `bun /tmp/grade-probe9.ts` | Value-cap 300,000 and 440,000 matrix = settle with separate `lot_value_cap` lines; 900,000 uncapped grade 460,000 |
| `bun /tmp/obs-check.ts` | Injected four graded corn lots: budgeted observation returns all four, `saleableLotsDropped` 4, `inventoryLookupTool` `get_inventory`, `buyerTerms` present; sales slice 8,526 chars |
| `bun /tmp/direct-probe2.ts` | `manage_storage dry_batch` on 17.5% corn to 14% → `US No. 1` |
| `bun /tmp/advisory-probe.ts` | Wet `sell_spot` and `settle_elevator` return `postDryingGrade: US No. 1`, gain 55c/bu, saving 53,144c, `dryingFirstTool: manage_storage`, `dryingFirstAction: dry_batch` |
| `bun /tmp/tick-timing.ts` | 4 engine ticks with `validate:false` took 21,644 ms (~5.4 s/tick); a 1,460-tick full year is ≈2.2 h → F-09 remains blocked |
| `lat check` | 235 pre-existing errors in the shared tree; **no error references the new `sales grade haircut readiness` section or touched lat.md links** |
| `bunx biome check <touched files>` | All edits introduced by this work are clean; remaining diagnostics are pre-existing in the shared tree (observe-views.ts:250/6300, logistics.ts noShadow and format at 1608, markets-tool-sell-spot.ts format at 753, drying.ts/storage.ts existing format/organizeImports) |
| `bun run types` | Timed out at 300 s (`tsc --noEmit`); a targeted `tsc --ignoreConfig` run over only the new test file also timed out at 120 s; an earlier background `bun run types` eventually terminated with **JavaScript heap out of memory** after ~82 min (4 GB heap). No TypeScript diagnostics were emitted. Re-run with a larger heap on an idle machine. |

### New regression test file

`tests/unit/engine/sales-grade-haircut-readiness.test.ts` covers F-01, F-02, F-03, F-05, F-06 and F-07 end-to-end through the tool entries. `tests/unit/engine/crop-zones.test.ts` adds the F-04 canonical-haircut test.

### Verification of the shared-workspace failures

- `p0-grain-quality-integrity.test.ts` was fixed at the fixture level (it previously set `phase: 'evening'` without advancing the tick, which now violates `assertClock`). Its 14 tests pass.
- `p0-observation-exposure.test.ts` has one unrelated pre-existing failure in cull candidacy; the sales-slice budget test was updated from the hard-coded 900 to `SALES_SLICE_CHAR_BUDGET` and passes.
- Stale drying-grade expectations that encoded the old narrow rule were updated to US No. 1: `wave-i-certifications-programs.test.ts` (`drying regrades...` passes), `v3-w1c-fixes.test.ts`, `enh-dryer-night.test.ts`, `agent-readiness-wave-c.test.ts`.
- `w4-storage-tools.test.ts` / `extended-systems-acceptance.test.ts` show unrelated pre-existing failures (mycotoxin risk 96 vs 100, contractor scarcity, insurance dates, buyer-terms override fixture, matrix capacity fixture); none are caused by these changes.
