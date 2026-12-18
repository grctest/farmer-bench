# Verification record — freezing processing line

## Method and evidence frame

- **Method**: source-first static audit. Direct source reads plus `grep`/`wc` symbol searches from `/workspace/farmer-bench`.
- **Forbidden actions not performed**: no `bun test`, `npm test`, check chain/CI, live model provider, or fixed-seed dispatcher probe (not authorized). No source, test, catalog, config or `lat.md/` file was modified.
- **Evidence frame (recorded, not executed)**: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon.
- **Labels**: **source-verified** for all current claims; **historical** only for prior-audit leads; **committed-artifact** for the published reference/prose figures (not used to prove current runtime behavior); **runtime-probed** = none. Source-derived arithmetic can prove unit-economics or an impossibility, but cannot prove a dispatcher path succeeds.

## Design docs read first (non-test `lat.md/*.md`, plus root README/CHANGELOG)

`lat.md/crop-operations.md` (Value-added processing; Specialty post-harvest), `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` index via catalog, `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`, `finance-night.md`, `scoring.md`, root `README.md`, `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/`/`deferred/` not used for status.

## Source files inspected (current tree)

| File | Symbols / lines verified |
|---|---|
| `src/farmbench/engine/value-added-processing.ts` | `PROCESSING_LINES.freezing` `:106-128`; `finishedGoodPriceCentsPerKg:206-214`; `SHELF_LIFE_SPOILAGE_SHARE:294`; `MAX_PROCESSING_LINES:288`; `finishedGoodSaleGate:625-666`; `buildProcessingLine:739-813`; `decommissionProcessingLine:836-883`; `processValueAddedBatch:887-1190`; `advanceProcessingNight:1196-1305`; `disposeExpiredFinishedGood:1308-1382`; grade/quality copy `:1120-1128`; `NO_PROVENANCE:1037` |
| `src/farmbench/tools/registry/value-added-processing.ts` | `valueAddedToolEntries` (4 entries, orders 144.2/145.2/146.2/146.3); `process_value_added_batch` handler `:117-175`; `get_value_added_status` `:179-305`; ignored args `:159-164` |
| `src/farmbench/tools/registry/market-channels.ts` | `sell_direct` `:463-…`; `finishedPrice` `:515`; gates `:876-894`; ignored args `:924-932`; price/settlement `:1149-1278`; lien `:818-825` |
| `src/farmbench/tools/registry/markets.ts` | `sellFinishedGoodLot:155-274`; `sell_product:909-961`; register-price routing `:927`; lineage checks `:222-238` |
| `src/farmbench/engine/market-sale-paths.ts` | `settledLotPriceCents:476-718`; `bookValueIsCostBasisOnly:556-559,694-695`; `GRADE_DISCOUNTS:367-380` |
| `src/farmbench/engine/grade-discounts.ts` | `frozen: 0` `:35`; `DEFAULT_GRADE_DISCOUNT:75` |
| `src/farmbench/engine/markets.ts` | `spotQuoteForLot:843-928`; `sellSpotLot:932-…`; caller-price clamp `:1036-1039` |
| `src/farmbench/engine/postharvest.ts` | `POSTHARVEST_LINES:46`; `postharvestProduceGrade:107-126`; `POSTHARVEST_PROCESSING_WINDOW_DAYS:184`; `processHarvestLot:500-…`; graded-lot stamps `:643-661` |
| `src/farmbench/engine/crop-quality.ts`, `infrastructure-assets.ts` | cited by current implementation notes; no defect found in scope |
| `src/farmbench/engine/observe-alerts.ts`, `observe-views.ts`, `observe.ts` | `VALUE_ADDED_PENDING_EXPIRY_DAYS:2226`; `valueAddedAlerts:2229-2299`; `observe-views.ts:5074`; `buildObservation` composition |
| `src/farmbench/engine/scoring.ts` | `structures` NAV `:790-796`; `inventory` NAV `:771-779` |
| `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts` | `assertValueAddedState` call `invariants.ts:158`; definition `invariants-extra.ts:958-1008` |
| `src/farmbench/engine/labor-system.ts` | `runNightDomainPasses` calls `advanceProcessingNight` `:533` and `advancePostharvestNight` `:535` |
| `src/farmbench/tools/registry.ts` | `availableToolsForState:1054-1088`; `LIVESTOCK_ONLY_TOOLS:1041-1051`; `sell_product` VA exemption `:1058-1061,1077` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | `TOOL_ARG_KEYS_BY_NAME` `:240-241`; `COMMON_TOOL_ARG_KEYS` (`lotId`, `lineId`) `:1215-1256` |
| `src/farmbench/tools/tool-codes.ts`, `runner/dispatcher.ts` | registered codes (no `NO_PROVENANCE`); `isKnownToolCode:989`; unregistered-code→`HARNESS_ERROR` `dispatcher.ts:1575-1587` |
| `src/farmbench/engine/scenario.ts` | `STARTING_CASH_CENTS = 10_000_000` `:82` (build affordability) |

## Trace completeness

For every stage the report records the public tool/action and argument surface, registry entry (order/domain/phase/availability), handler, engine mutation, Night/scheduler caller where applicable, persisted state and invariant guard, observation/alert, ledger/NAV settlement, and exact source symbol. Every material claim is labelled source-verified in the stage documents. A helper, constant or notice without a live caller was not treated as an implemented loop: `advanceProcessingNight` has a live Night caller (`labor-system.ts:533`); `valueAddedAlerts` is spread into observation (`observe-views.ts:5074`); `finishedGoodPriceCentsPerKg` has live settlement callers in both outlets.

## Limits

- **No runtime success is claimed.** In particular, no fixed-seed dispatcher path was run, so reachability of a completed `freezing` sale through the live dispatcher remains source-derived, not probed.
- **Economics not established.** Stage 9 arithmetic is conditional on obtaining raw produce lots and does not prove a 365-day profit; the published scripted reference artifact is committed-artifact evidence only.
- **Historical reports** in the target folder were read as leads. Every prior finding was re-derived from current source: prior F-01 → this F-01, prior F-04 → this F-01 (same source-quality gap), prior F-02 → this F-03, prior F-03 → this F-04, prior F-05 → this F-05. All remain open; the new F-02 (`NO_PROVENANCE`) was found in this pass. No prior finding was carried forward on authority alone.
