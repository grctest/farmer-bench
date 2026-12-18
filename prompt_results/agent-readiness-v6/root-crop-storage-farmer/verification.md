# Verification record — root-crop storage specialist

## Scope and constraints honored

| Constraint | Status |
|---|---|
| Read design docs first, only non-test Markdown directly under `lat.md/` + root `README.md` + `CHANGELOG.md` | Done. `lat.md/crop-operations.md`, `crops.md`, `marketing-channels.md`, `events-markets.md`, `enterprise-economics.md`, `compliance-trade.md`, `environmental-systems.md`, `weather.md`, `finance.md`, `finance-night.md`, `scoring.md`, `state-seams.md`, `invariants.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` were read in full; remaining top-level docs were search-traced where they name root/storage/sale/scoring symbols. `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/`, `deferred/` not read. |
| No `bun test` / test harness / CI / `tsc` chain | Honored — no test or check command run. |
| No live model provider / LLM API | Honored. |
| No source/test/catalog/config/`lat.md/` modification | Honored — only the seven report files in `prompt_results/agent-readiness-v6/root-crop-storage-farmer/` were written. |
| Fixed-seed dispatcher probe | **Skipped** — no authorization. Runtime behavior **not re-probed**. |
| Prior reports treated as historical leads | Honored — no prior report in the target folder existed; grep of `prompt_results/**` used only to locate leads; every material finding re-derived from current source. |

## Seed / ruleset / opening scenario / horizon recorded in every matrix

`--seed 1` (illustrative fixed seed, **not executed**) · ruleset `standard` · opening scenario default 365-day FarmBench farm · horizon 365 days / 1,460 ticks / phases M-A-E-N-R.

## Evidence classes actually used

- **source-verified** — all 19 findings and every stage-matrix row, derived from exact file/symbol/line in the current tree.
- **committed-artifact** — catalog JSON values (`crops/potato.json`, `crops/sugar_beet.json`, `products/seed.json`, `products/crop_protection.json`, `grain-handling.json`, `markets/markets.json`) and `docs/reference/**` profitability evidence; these are dated files, **not** proof of today's runtime.
- **runtime-probed** — **none**.
- **historical** — the prior F24-01 claim and the prompt's "still open / none resolved" note, both superseded by current source.

## What was source-verified

1. **Registry / schema / dispatcher:** `TOOL_REGISTRY` (`tools/registry.ts:844-905`), `TOOL_BY_NAME` duplicate throw (`:908-917`), `providerVisibleTools` (`:968-970`), `availableToolsForState` (`:1054-1088`), `exportToolSchemas` (`:1157-1218`), `validateToolArgs` (`runner/tool-validation.ts:252-327`), `normalizeToolArgKeys` (`registry-types.ts:354-402`), `invokeTool`/`invokeToolCore` (`runner/dispatcher.ts:944-966, 1084+`). Exactly one registry entry and no shadow/alias for each root tool; non-destructive rejection returns unchanged state hash.
2. **Harvest → lot:** `harvestQualityOverlay` (`crop-quality.ts:855-1177`), `potatoCureOutcome` (`:139-203`), `sugarBeetQuality` (`:323-355`), `harvestGradeForCrop` (`:2738-2752`), `applyHarvestCompletion` (`crop-completion-harvest.ts:886-900, 1421-1464, 1603-1664`), `harvestToInventory` (`harvest.ts:808-925`). Root units `cwt`/`t` from catalog `yield_ceiling` (`crop-completion.ts:1152-1155`); safe-integer quantity (`harvest.ts:843-849`).
3. **Cure/store:** `storageToolEntries` (`storage.ts:2344-3368`), `store_root_crop` (`:2794-3122`), `findOrCreateRootStructure` (`:452-562`), `protectClampPaid` (`:281-376`), `build_root_storage` (`operations.ts:557-662`), conversions/capacity (`storage-logistics.ts:131-207, 257-275`), Night decay (`crop-quality.ts:1264-1631`, caller `agronomy.ts:2194-2210`, single-writer skip `market-system.ts:602-611`), grain-only separation (`drying.ts#safeStorageMoisture`, `storage-logistics.ts#binPrepSpoilageMultiplier` callers).
4. **F24-01 resolution:** caller `frostProtection`/`clampCondition:'protected'` echoed in `ignoredArgs` (`storage.ts:2932-2935, 3099-3101`); only `protectClampPaid` sets `protected` with a 1,200c balanced posting (`:272, 281-376`); auto-created structure is funded (`:452-562`). No money-mint reproduced.
5. **Sale:** `sell_spot` (`markets-tool-sell-spot.ts:124-988`, phase `E`), `sellSpotLot` (`markets.ts:932-1138`), `settledLotPriceCents`/`GRADE_DISCOUNTS`/`gradeDiscountFromPriceCents` (`market-sale-paths.ts:367-405, 476-718`; `grade-discounts.ts:15-67`), `sell_direct` (`market-channels.ts:466-1385`), `sell_product` crop redirect (`markets.ts:962-985`, `market-sale-redirect.ts:22-56`), lien/standing/hold gates.
6. **NAV / invariants / observation:** `scoreFarmRun`/`computeDetailedNav`/`collectRawSums` (`scoring.ts:771-779, 1291-1367, 1922-1937`), `assertStateInvariants` (`invariants.ts:127-240`), `buildObservation`/`v6ObservationViews` (`observe.ts:4013-4020, 221, 462-502, 700-707`).
7. **Year boundary:** absolute ordinal `yearIndex*365+day` (`crop-quality.ts:1269, 1373`), clock rollover (`clock.ts:125-130`), field-history/plow persistence (`field-history.ts:783-831`, `scheduler/carry-over.ts:56-60`).

## Impossibilities / defects provable from source (no runtime needed)

- The provider schema for `store_root_crop` cannot express `clampCondition`/`clampHoldDays`/`frostProtection`/`ventilationOn`, and the closed dispatch schema rejects them (`additionalProperties:false`) — a static schema/validation impossibility (F24-02).
- `t` has two different kg bases in current source (root capacity 1,000 kg; residue 907.18474 kg) — a static unit contradiction (F24-03).
- No direct channel lists `sugar_beet`, yet the crop-lot redirect advertises `sell_direct` for it — a static catalog/redirect contradiction (F24-06).
- `clampHoldDays` has no consumer outside write/observe — a static dead-field finding (F24-05).
- Source-derived arithmetic shows ceiling-yield revenue exceeding seed/spray costs for both roots; this proves plausibility **only**, not achieved profit.

## What is explicitly NOT claimed

- No claim that any dispatcher path succeeded — runtime not re-probed.
- No claim of persona profitability. Committed reference evidence (`lat.md/scoring.md:101`, `CHANGELOG.md:157,162`) records all reference seeds as unprofitable; those are historical/committed-artifact facts, not a root-crop result.
- No claim that a second potato/sugar-beet cycle can occur on the **same field** inside one run; source shows it is blocked by `FIELD_OCCUPIED`, final-planting windows, GDD ceilings and one-history-row-per-crop-year. A second lot on a **different field** is reachable from source.
- No claim that grain-only drying/bin-prep gates are applied to root lots — source explicitly proves they are not.
- No claim that F24-01 still reproduces. Current source resolves it; the prompt's "still open" note is stale relative to the tree.

## Stage verification checklist

| Stage | Verified source anchors | Verdict |
|---|---|---|
| 1 Orientation | `observability.ts:495,2295,1674`; `observe.ts:500`; `profit-levers.ts:21` | PASS (one Low disclosure gap) |
| 2 Acquisition/planting | `inputs.ts:158`; `field-work.ts:291`; `registry-work-order-planting.ts:367,661,1591,1661`; `seed.json:182,198` | PASS |
| 3 Tending | `field-work.ts:187,370,470,589,699`; `application-constraints.ts:427,519`; `work-order-planning.ts:444` | PASS |
| 4 Harvest | `crop-quality.ts:109,139,269,323,855,2738`; `crop-completion-harvest.ts:886,1421,1603`; `harvest.ts:808` | PASS with Medium gaps |
| 5 Cure/store | `storage.ts:281,452,2344,2794`; `operations.ts:557`; `storage-logistics.ts:131,257`; `crop-quality.ts:1264`; `agronomy.ts:2194`; `market-system.ts:602` | PASS core / High schema gap |
| 6 Sale | `markets-tool-sell-spot.ts:124`; `markets.ts:932`; `market-sale-paths.ts:185,287,367,476`; `market-channels.ts:466`; `markets.ts:962` | PASS with Medium gaps |
| 7 Profit/repeat | `scoring.ts:771,1291,1922`; `invariants.ts:127`; `observe.ts:221,462,700`; `clock.ts:125`; `field-history.ts:783` | Settled/durable PASS; economic Not verifiable |

## Final verdict restatement

**Partially functional.** Technical support is present end-to-end but with one High schema/validation gap and eight Medium partial mechanics. Economic viability is **Not verifiable** from a source-only audit; source arithmetic establishes plausibility, not profitability, and no runtime probe was performed.
