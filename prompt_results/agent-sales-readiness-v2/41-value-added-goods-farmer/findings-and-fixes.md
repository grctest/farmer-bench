# Findings and fixes — value-added goods farmer

Severity-ranked findings from an original, source-verified audit of the finished-good price/spoilage loop against the current tree. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; several v1 gaps are now closed and are listed under **Resolved since v1**. One fixed-seed probe was attempted three times and blocked by EIO, so no runtime figures are claimed. Cross-references point to the stage documents in this folder. [[lat.md/crop-operations#Value-added processing]]

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Info (works)** | Engine price → `sell_product`/`sell_direct` → cash, provenance, expiry and food-safety gate are live end to end. | 3–6 |
| F-02 | Medium | `PROCESSING_LINES` prices/yields/shelf lives are hard-coded provisional constants outside catalog and calibration. | 2, 8 |
| F-03 | Medium | `get_observation` exposes only value-added counts; lot-level detail lives in a separate tool. | 1 |
| F-04 | Medium | `specialty_sale` opportunity steers `VAL-LOT-` lots to `settle_specialty_contract`, which needs an unrelated contract. | 1 |
| F-05 | Medium | Buyer standing is route-dependent; `sell_product` finished-good branch never calls `recordSaleReputation`. | 4, 8 |
| F-06 | Medium | `sell_direct` finished-good branch skips `finishedGoodSaleBlock` that `sell_product` applies. | 4, 5 |
| F-07 | Low | Prompt's `sellFinishedGoodLot` is a private helper, not an invokable tool. | 4 |
| F-08 | Medium-High | No committed 365-day value-added evidence; baseline is grain-only with 12 mechanics and none for finished goods. | 8 |
| F-09 | Info | Fixed-seed probe unavailable: three attempts failed with EIO before any run started. | 7 |

---

## F-01 — Info (works) — finished-good sale and spoilage gates are live

- **Evidence:** `finishedGoodPriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts:145-153`) has four live production callers — `src/farmbench/tools/registry/markets.ts:91,544`, `src/farmbench/tools/registry/market-channels.ts:256` and `src/farmbench/tools/registry/value-added-processing.ts:84`. The private `sellFinishedGoodLot` (`markets.ts:77-178`) rejects spoiled batches at `:108-112`, requires a matching origin batch/provenance at `:113-134`, applies `finishedGoodSaleBlock` at `:135-152`, and passes the engine quote to `sellSpotLot` at `:153-163`, refreshing cash from the ledger at `:164-177`. Night spoilage is wired through `advanceProcessingNight` (`value-added-processing.ts:588-628`) called from `src/farmbench/engine/labor-system.ts:554`.
- **Effect:** the narrow lens's core claim holds — the published price is observable via `get_value_added_status`, becomes real cash, and an out-of-date lot cannot mint cash. [[lat.md/events-markets#Markets and prices]] [[lat.md/compliance-trade#Food safety]]
- **Fix:** none required; preserve with regression tests and re-run the seed-1 pair once the mount permits (F-09).

## F-02 — Medium — provisional prices bypass catalog and calibration

- **Evidence:** `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:38-135`) and its comment (`:31-37`) state the sale prices are provisional because the product catalog has no `processed_*` rows; searching `src/farmbench/catalog` confirms none. Prices therefore skip `validateCatalogValue`, `PROVISIONAL_REGISTER`, `SOURCE_REGISTER` and `CALIBRATION_BANDS`. [[lat.md/catalog-domains#Schema and validation]] [[lat.md/validity#Calibration and performance]]
- **Effect:** an agent cannot discover or validate the 8,500/9,500/1,200/1,500/3,000 c/kg quotes through catalog tools or published validity evidence; rebalancing requires a source edit.
- **Fix:** add processed-product catalog rows with price, yield, shelf life, labour and energy bands, load via `loadCatalogBundle`/`validateCatalogValue`, register in `PROVISIONAL_REGISTER`/`SOURCE_REGISTER`, add calibration bands, and keep `finishedGoodPriceCentsPerKg` as the single accessor so all four callers reprice together.

## F-03 — Medium — observation exposes only counts

- **Evidence:** `valueAddedObservation` (`src/farmbench/engine/observe-alerts.ts:1140-1152`) returns only `hasLines`, `lineCount`, `batchCount`, `batchesInFlight`, `spoiledBatches`; `Observation['valueAdded']` (`src/farmbench/engine/observe.ts:1048-1054`) has no lot-level fields. The data exists in `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:64-96`), so this is a projection gap, not missing state. [[lat.md/tools#Observations]]
- **Effect:** an agent reading only `get_observation` cannot identify which lot to sell, its grade, price or remaining shelf life.
- **Fix:** extend `Observation['valueAdded']` with a bounded finished-lot array sourced from the same accessor used by `get_value_added_status`.

## F-04 — Medium — finished-lot opportunity advertises the wrong tool

- **Evidence:** `specialty_sale` activates when inventory contains a `VAL-LOT-` id (`src/farmbench/engine/profit-opportunities.ts:379-390`, relevance at `:504`) but its `tool` is `settle_specialty_contract` (`:42-46`), which requires a signed contract. The working sale tools appear only under generic `direct_sale` (`:36-40`).
- **Effect:** the agent is steered to a tool that cannot settle a finished lot without an unrelated contract, risking wasted calls or an abandoned sale.
- **Fix:** split the opportunity: `finished_good_sale` with `tool:'sell_product'` for a `VAL-LOT-` lot, keeping `settle_specialty_contract` gated on a real signed contract.

## F-05 — Medium — buyer standing is route-dependent

- **Evidence:** `sell_product`'s finished-good branch (`src/farmbench/tools/registry/markets.ts:544-573`) makes no `recordSaleReputation` call; `sell_direct` updates `counterpartyStanding[channelId]` at `src/farmbench/tools/registry/market-channels.ts:638-661`. [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** a value-added agent using the prompt's `sell_product` route books cash but makes no progress in buyer reputation, leaving one of the brief's settlement destinations untouched.
- **Fix:** call `recordSaleReputation(state, COUNTERPARTY..., revenueCents)` on the finished-good branch of `sell_product`, reusing the helper already used on the spot path.

## F-06 — Medium — `sell_direct` skips the finished-good food-safety gate

- **Evidence:** `finishedGoodSaleBlock` (`src/farmbench/engine/food-safety.ts:213-223`) is called by `sell_product` at `src/farmbench/tools/registry/markets.ts:135-152`, but the `sell_direct` finished-good branch (`src/farmbench/tools/registry/market-channels.ts:373-388,545-685`) checks only `spoiled` and never calls it.
- **Effect:** withdrawal/traceability enforcement depends on which public tool the agent picks for the same lot; one outlet can settle a lot the other would reject.
- **Fix:** route both finished-good sale tools through `finishedGoodSaleBlock`, reusing `matchingWithdrawalActive` and `traceabilityComplete` as `markets.ts:135-143` does.

## F-07 — Low — prompt's sale symbol is a private helper

- **Evidence:** `sellFinishedGoodLot` is a plain `function` at `src/farmbench/tools/registry/markets.ts:77` with no `export` and no `OrderedToolDefinition` entry; the public names are `sell_product` (`:527`) and `sell_direct` (`market-channels.ts:243`), both assembled in `src/farmbench/tools/registry.ts:147`.
- **Effect:** an agent following the prompt literally tries a tool that does not exist and gets `UNKNOWN_TOOL`, even though equivalent functionality is reachable under other names.
- **Fix:** export a thin `sell_finished_good_lot` tool or update the persona/docs to name `sell_product`/`sell_direct` explicitly.

## F-08 — Medium-High — no committed full-season value-added evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:1-45` is `scripted_farm_year`, 365 days, with `harvestedCropLots:1` and no value-added field; its 12 `mechanicScenarios` (`:48-330`) and `src/farmbench/runner/scripted.ts:1013-1216` contain no processing-line or finished-good sale sequence. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no published counterfactual shows that running the value-added tech tree changes cash, NAV or score over a season.
- **Fix:** add a `value_added_year` driver/mechanic scenario that sources a raw kg lot, builds a line, processes, sells in date, holds a lot to expiry, and publishes score/NAV for seeds 1–3; verify it in `scripts/check-reference-year.ts`.

## F-09 — Info — probe availability

- **Evidence:** three `./node_modules/.bin/bun run farmbench run --seed 1` attempts failed before the run started with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; `/workspace/.tools/bun` was unavailable as a fallback. No live model provider was invoked and no result was fabricated.
- **Effect:** runtime evidence is unavailable here; findings rest on source-verified caller chains and the committed baseline. A failed probe elsewhere must not be read as a mechanic defect.
- **Fix:** retry on a stable mount, pin a reproducible `--seed 1` probe script, and rely on the caller chains/regressions as portable evidence. [[lat.md/validity-evidence#Automated evidence assembly]]

## Resolved since v1

- **v1 F-05 (no provenance gate)** is fixed: `sellFinishedGoodLot` now requires an origin batch and a consistent `processedFromLotId` before pricing (`src/farmbench/tools/registry/markets.ts:113-134`).
- **v1 F-06 (dead `finishedGoodSaleBlock`)** is fixed on the `sell_product` path: the gate is called at `src/farmbench/tools/registry/markets.ts:135-152`; it is still missing on `sell_direct` (F-06 above).
- **v1 F-03 enabling-tool half** is fixed: `valueAddedAlerts` (`src/farmbench/engine/observe-alerts.ts:1124-1138`) is now spread into the alert set at `src/farmbench/engine/observe-views.ts:1789` and gains an inferred `enablingTool` at `:1791-1802`; the lot-level projection half remains open (F-03 above).

## Recommended fix order

1. **F-08** — add a value-added fixed-seed scenario so the strategy has season-level evidence.
2. **F-02** — move prices/yields/shelf lives into the catalog and calibration chain.
3. **F-04, F-03** — make the loop perceivable: correct sale opportunity and lot-level observation.
4. **F-05, F-06** — make buyer standing and the food-safety gate route-independent.
5. **F-07, F-09** — align the public tool name with the persona and pin a reproducible probe once the mount permits.
