# Findings and fixes — bouquet / wreath value-added farmer

Severity-ranked, evidence-based. Every finding is either a file/symbol pair with a live-caller chain or a quoted fixed-seed probe result. Defect classes are kept distinct: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — Named sale tool is private; agent cannot call it (Medium, dead/missing)

- Evidence: `src/farmbench/tools/registry/markets.ts:111` declares `function sellFinishedGoodLot(...)` with no `export` and no `ToolDefinition`; its sole caller is `:675` inside `sell_product` (`:654`). `tools/registry.ts:76,161` registers `marketsToolEntries`, not the helper.
- Impact: an agent following the prompt's tool name gets no dispatcher route; the sale is still reachable only under `sell_product` with a `processed_*` product id.
- Fix: either export and register `sellFinishedGoodLot` as an alias tool with the same price/gate logic, or update the tool catalog/observation to name `sell_product` as the single finished-good outlet and remove the private name from agent-facing docs. Do not duplicate the settlement body; delegate to the existing helper.

## F-02 — Finished-good prices are uncalibrated code literals that reach cash (Medium, uncalibrated)

- Evidence: `PROCESSING_LINES.salePriceCentsPerKg` at `engine/value-added-processing.ts:56,69,92,115,139,157,170,183`; the register comment at `:37-43` states the catalog has no `processed_*` rows; repo-wide scan of `src/farmbench/catalog` found zero `processed_*` records. Live callers of the price helper: `tools/registry/markets.ts:125,669`, `tools/registry/market-channels.ts:384`, `tools/registry/value-added-processing.ts:109`.
- Impact: bouquet 4,200c/kg and wreath 3,600c/kg become real cash at `markets.ts:181-206` but have no catalog provenance or calibration band, so a season's profit can be driven by an unvalidated constant.
- Fix: add `processed_bouquet`, `processed_wreath`, `processed_dried_flowers` rows to the product catalog with `provenance.economics`, load them through `catalog/products.ts#parseProductCatalog`, and have `finishedGoodPriceCentsPerKg` read the loaded catalog value with the current literal only as a documented fallback. Add a calibration band under `validity/`.

## F-03 — Sale-time expiry checks a nightly flag, not the lot's shelf-life date (Medium, silent default)

- Evidence: `advanceProcessingNight` (`engine/value-added-processing.ts:824-896`) sets `batch.spoiled` only on a night tick (caller `engine/labor-system.ts:691`); the sale outlets read that flag (`tools/registry/markets.ts:144-148`, `tools/registry/market-channels.ts:660-674`). `finishedGoodSaleGate` (`:417-451`) checks lineage/withdrawal but never compares `producedDay + shelfLifeDays` to `clock`.
- Impact: a finished lot sold before the nightly pass can settle after its 10-/14-day shelf life has elapsed; the rejection depends on driver ordering rather than the dated lot contract.
- Fix: add a date-based `EXPIRED_PRODUCT` branch inside `finishedGoodSaleGate` using the batch's `producedYearIndex/producedDay/shelfLifeDays` and `clock`, keep the nightly write-down as the NAV effect, and call the gate from both `sell_product` and `sell_direct` before any quote is computed.

## F-04 — `gradedLotSaleGate` is wired to only one outlet (Low, dead on other paths)

- Evidence: definition `engine/value-added-processing.ts:332-358`; sole production caller `tools/registry/market-channels.ts:638`. `engine/market-system.ts:1180` and `tools/registry/markets.ts:171` call `finishedGoodSaleGate` instead. Finished bouquet lots are `processed_*`, so this gate does not cover them.
- Impact: a `-GRADED` flower lot can bypass expiry/withdrawal checks at `sell_spot`/`sell_product`; parallel gate names invite drift.
- Fix: route all sale outlets through one combined gate helper that applies both `gradedLotSaleGate` and `finishedGoodSaleGate` by lot kind, and delete the single-path special case.

## F-05 — No runtime evidence of a real season sale; proxy-only lens (High, advisory-only evidence)

- Evidence: fixed-seed probe `bun src/farmbench/cli.ts run --seed 1` attempted five times; each aborted before dispatch with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<run|archive-run|timeline|report>.ts"`. No ledger delta observed. The registered lens is `proxyLens(marketLens('61-flower-bouquet-value-added-farmer', 'bouquet value-added quote (priced proxy)', 640, 300))` at `runner/lifecycle-drivers-environmental.ts:1481-1488`; `proxyLens` is defined at `:1453-1456` as marking advisory seam with a priced proxy. `lat.md/flowers#Validation and evidence` confirms seven flower proxy lenses for prompts 59–65.
- Impact: no committed 365-day artifact shows bouquet/wreath cash, receivable, NAV or standing.
- Fix: add a non-proxy counterfactual that dispatches `process_value_added_batch` then `sell_product` on a `processed_bouquet` lot with fixed seed, and asserts cash + inventory delta and `EXPIRED_PRODUCT` on the expired arm. A fix that only adds an observation field does not close this.

## F-06 — Stale authority comment in the settlement module (Low, documentation drift)

- Evidence: `engine/market-sale-paths.ts:119-122` says the forwarded table covers grain, forage, malting, apiary and grain handling, omitting ornamentals, while `grade-discounts.ts:58-64` contains the four florist keys and the alias is the same object (`:128-129`). Runtime probe confirmed identity and rates.
- Impact: an agent reading the cited settlement module may conclude the florist ladder is absent and fabricate a workaround.
- Fix: update the comment at `market-sale-paths.ts:119-122` to state that the canonical table also owns `florist_a/b/c/cull`, with a source link to `grade-discounts.ts#GRADE_DISCOUNTS`.

## Verified working (not findings)

- `PROCESSING_LINES` bouquet/wreath/dried-flower entries and per-line capacity (`value-added-processing.ts:146-185`); `rawLotQuantityKg` bunch conversion (`:252-274`).
- `finishedGoodPriceCentsPerKg` live callers and authoritative price (`markets.ts:125,669`; `market-channels.ts:384`; `value-added-processing.ts:109`).
- Grade inheritance from source lot (`:762-767`) and monotone florist haircuts (`grade-discounts.ts:58-64`).
- Caller price/grade args reported ignored (`markets.ts:684-697`; `market-channels.ts:691-699`).
- Real labour/energy cash posting (`:665-671`, `:729-748`) and 60% nightly write-down (`:842-869`).
