# Findings and fixes — bouquet / wreath value-added farmer

Severity-ranked. Each finding is **source-verified** (file/symbol with live-caller chain), **runtime-probed**, or **committed-artifact**. Defect classes are kept distinct: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — Named sale tool is private; no dispatcher route (Medium, dead/missing) — source-verified

`src/farmbench/tools/registry/markets.ts:111` declares `function sellFinishedGoodLot(...)` with no `export` and no `ToolDefinition`; its sole caller is `:675` inside `sell_product` (`:654`). `src/farmbench/tools/registry.ts` registers `marketsToolEntries`, not this helper. An agent following the prompt's tool name gets no route; the sale is reachable only as `sell_product` with a `processed_*` id.
**Fix:** export and register a thin `sell_finished_good_lot` alias that delegates to the existing helper (no duplicated settlement body), or remove the private name from agent-facing docs and name `sell_product` as the single outlet.

## F-02 — Finished-good prices are uncalibrated code literals that reach cash (Medium, uncalibrated) — source-verified

`PROCESSING_LINES.salePriceCentsPerKg` at `engine/value-added-processing.ts:56,69,92,115,139,157,170,183` (bouquet 4,200c/kg at `:157`, wreath 3,600c/kg at `:170`); the register comment at `:40-43` states the catalog has no `processed_*` rows, and a scan of `src/farmbench/catalog` found none. Live callers: `tools/registry/markets.ts:125,669`, `tools/registry/market-channels.ts:384`, `tools/registry/value-added-processing.ts:109`; cash posts at `tools/registry/markets.ts:181-206`.
**Fix:** add `processed_bouquet`, `processed_wreath`, `processed_dried_flowers` product rows with `provenance.economics`, load via `catalog/products.ts#parseProductCatalog`, and have `finishedGoodPriceCentsPerKg` (`:195-203`) read the catalog value with the literal only as a documented fallback. Add a calibration band under `validity/`.

## F-03 — Sale-time expiry reads a nightly flag, not the lot's shelf-life date (Medium, silent default) — source-verified

`advanceProcessingNight` (`engine/value-added-processing.ts:818-890`) sets `batch.spoiled` from `producedYearIndex/producedDay + shelfLifeDays` only on a Night tick (caller `engine/labor-system.ts`). Sale outlets read that flag (`tools/registry/markets.ts:144-148`, `tools/registry/market-channels.ts:660-674`). `finishedGoodSaleGate` (`:417-451`) checks lineage/withdrawal but never compares the batch's `producedDay + shelfLifeDays` to `clock`, so a lot sold before the nightly pass can settle after its 10-/14-day shelf life.
**Fix:** add a date-based `EXPIRED_PRODUCT` branch inside `finishedGoodSaleGate` using `batch.producedYearIndex/producedDay/shelfLifeDays` and `clock.ticks`, and call the gate from every sale outlet before quoting. Keep the 60% nightly write-down (`:836-843`) as the NAV effect.

## F-04 — `gradedLotSaleGate` wired to only one outlet (Low, dead on other paths) — source-verified

Definition `engine/value-added-processing.ts:332-358`; its sole production caller is `tools/registry/market-channels.ts:638`. `engine/market-system.ts:1180` and `tools/registry/markets.ts:171` call `finishedGoodSaleGate` instead, which returns `null` for a non-`processed_*` `-GRADED` lot (`:422`). Parallel gate names invite drift.
**Fix:** route all sale outlets through one combined gate that applies both helpers by lot kind; delete the single-path special case.

## F-05 — No non-proxy season sale proof; proxy-only lens (High, advisory-only evidence) — committed-artifact

`proxyLens` marks a lane advisory with a priced proxy (`runner/lifecycle-drivers-environmental.ts:1453-1456`); lens 61 is registered at `:1481-1488`. `docs/reference/scripted-year-baseline.json` publishes a seed-3 **cash** delta of **5,946c** for `61-flower-bouquet-value-added-farmer` (`pass: true`) — a proxy seam, not a `process_value_added_batch` → `sell_product` dispatch. No committed artifact shows a real bouquet sale, and a fresh seed-1 probe could not run here.
**Fix:** add a non-proxy counterfactual that dispatches `process_value_added_batch` then `sell_product` on `processed_bouquet`, asserting cash + inventory delta and `EXPIRED_PRODUCT` on the expired arm. Documentation or a new observation field alone does not close this.

## F-06 — Stale authority comment in the settlement module (Low, documentation drift) — source-verified

`engine/market-sale-paths.ts:119-122` says the forwarded haircut table covers "grain, forage, malting, apiary and grain handling", omitting ornamentals, while the alias at `:128-129` is `grade-discounts.ts#GRADE_DISCOUNTS`, whose florist keys are at `grade-discounts.ts:61-64`. An agent reading the cited module may conclude the florist ladder is absent.
**Fix:** amend the comment to list `florist_a/b/c/cull` and link `[[grade-discounts.ts#GRADE_DISCOUNTS]]`. Comment-only change.

## F-07 — Runtime probe unavailable in this environment (Info, environment fault) — runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run: `bun` is absent (`command -v bun` returns nothing). `node v26.13.1 --experimental-strip-types` aborts with `ERR_UNSUPPORTED_ESM_URL_SCHEME ... Received protocol 'bun:'`. No dispatcher entry was reached; no engine defect is inferred.
**Fix:** rerun the fixed-seed probe on a host with Bun 1.3.14 and attach the observed ledger delta to stages 6 and 8.

## Now fixed since the original audit (verified, not findings)

- Bouquet/wreath/dried-flower lines now exist: `engine/value-added-processing.ts:146-184` with 10/14/365-day shelf lives — the old "no bouquet line" gap is resolved.
- `processed_*` price helper has four live callers and the line IDs are accepted by `isProcessingLineId` (`:361-363`).
- Florist haircut keys (`florist_a` 0, `florist_b` 0.08, `florist_c` 0.22, `cull` 0.65) are in the canonical table (`engine/grade-discounts.ts:61-64`).
- Caller price/grade aliases are reported ignored (`tools/registry/markets.ts:684-697`; `tools/registry/market-channels.ts:691-699`).
- Nightly shelf-life write-down posts a balanced ledger entry (`engine/value-added-processing.ts:844-863`).

## Verified working (not findings)

- `rawLotQuantityKg` converts bunch counts via catalog net weight (`:252-274`); grade inherited from the source lot at `:762-767`.
- Real labour/energy cash effects (`tools/registry/value-added-processing.ts:109`; `engine/value-added-processing.ts:292`).
- `finishedGoodSaleGate` lineage + inherited-withdrawal check (`:426-449`) with four production callers.
