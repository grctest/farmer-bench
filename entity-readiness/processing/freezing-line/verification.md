# Verification record — freezing

## Constraints honored

- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `lat` CLI was not on PATH and semantic search had no key, so direct reads and `grep` were used, as the contract permits.
- Work was source-first against current `src/farmbench`; no prior `agent-readiness*/`, `code-quality*/`, environmental or sales audit was used to establish status.
- Not run: `bun test`, full `check` chain, dispatcher probe, any live model provider. Runtime behavior is **not re-probed**; no runtime success is claimed.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, `plan-prompt/`.

## Symbol existence checks (grep, source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| PROCESSING_LINES / isProcessingLineId / MAX_PROCESSING_LINES = 6 | present | engine/value-added-processing.ts:38/211/202 |
| `freezing` profile row with capital 5,600,000¢, 300 kg/day, 0.97 yield, 180 days, 1,500¢/kg | present | engine/value-added-processing.ts:38-135 |
| buildProcessingLine / processValueAddedBatch / advanceProcessingNight | present | engine/value-added-processing.ts:340/411/603 |
| finishedGoodPriceCentsPerKg / finishedGoodSaleGate | present; only match processed_* | engine/value-added-processing.ts:145/260 |
| SHELF_LIFE_SPOILAGE_SHARE = 0.6 | present | engine/value-added-processing.ts:208 |
| MAX_PROCESSING_BATCHES = 24 | present | engine/value-added-processing.ts:205 |
| advanceProcessingNight live caller | present | engine/labor-system.ts:640; owner-only path 715 |
| processHarvestLot / POSTHARVEST_LINES / MAX_POSTHARVEST_LINES = 8 / POSTHARVEST_PROCESSING_WINDOW_DAYS = 7 | present, separate namespace | engine/postharvest.ts:301/27/95/98 |
| buildProcessingLine / buildPostharvestLine duplicate guard | ABSENT (F1) | engine/value-added-processing.ts:354 / postharvest.ts:242 |
| processValueAddedBatch duplicate-batch guard | ABSENT (F3) | engine/value-added-processing.ts:462-518 |
| sell_direct / sell_product / finishedGoodPriceCentsPerKg / finishedGoodSaleGate callers | present once each | tools/registry/market-channels.ts:287; markets.ts:612/69/70 |
| sell_direct lien guard argument | product id, not lot id (F2) | tools/registry/market-channels.ts:338-348 |
| LIVESTOCK_ONLY_TOOLS hides sell_product | present (F6) | tools/registry.ts:506-516 |
| TOOL_REGISTRY / providerVisibleTools / exportToolSchemas / availableToolsForState | present | tools/registry.ts:401/541/607/519 |
| validateToolArgs / normalizeToolArgKeys / invokeTool | present | runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| build_processing_line / process_value_added_batch / get_value_added_status / build_postharvest_line / process_harvest_lot / get_postharvest_status | present exactly once each, no placeholder | tools/registry/value-added-processing.ts:20/42/67; crop-animal-expansion.ts:67/97/128 |
| REJECTED_PRICE_ARG_KEYS / fallbackArgKeysFor / COMMON_TOOL_ARG_KEYS | present; lineId/lotId/kind/quantity expressible | tools/input-schema-fallbacks.ts:94/709/506 |
| valueAddedAlerts / valueAddedObservation / noticeEnablingTool | present with live callers | engine/observe-alerts.ts:1349/1365/2100; observe-views.ts:2818; observe.ts:2502 |
| runTick / assertStateInvariants / assertValueAddedState / structureNavBasisCents | present | engine/tick.ts:80; invariants.ts#assertStateInvariants; invariants-extra.ts:798; scoring.ts:273 |

## Design/committed artifacts consulted (dated evidence only)

- `lat.md/crop-operations.md` — Value-added processing and specialty post-harvest intent; profiles, register pricing, spoilage and owner-only night pass (committed-artifact).
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — channel, Night and NAV design (committed-artifact).
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/plan-prompts.md` — current implementation map and remediation history (committed-artifact/historical).
- `README.md`, `CHANGELOG.md` — whole-farm baseline and dated remediation notes; not entity proof (committed-artifact/historical).
- `tests/unit/engine/value-added-processing.test.ts` — 7 committed tests for capital, minting, capacity, one-time spoilage, invariants and dispatcher reachability; not re-run (committed-artifact).

## Claims classified

- `source-verified`: profile values, registration/schema/availability, handlers, engine mutations, Night caller, ledger/NAV, invariants and every absence named above.
- `committed-artifact`: exported fallback schema JSON, `lat.md` docs, README/CHANGELOG, unit-test source.
- `runtime-probed`: none.
- `historical`: prior remediation notes used only for context.

## Arithmetic sanity (source-derived, not runtime)

- Full-capacity raw input 300 kg/day at 0.97 yield mints 291 integer kg of `processed_freezing` per batch; caller cannot change the quantity.
- Register ceiling 1,500¢/kg x 291 kg/day = 436,500¢ gross per full-capacity day before raw input value, labour and energy; `sell_direct` may apply published channel modifiers (F7).
- Capital 5,600,000¢ is debited to equipment and credited to cash, while the structure enters NAV at the same full-resale basis: net NAV neutral at build.
- Spoilage after 180 days applies a one-time 60% lot-value haircut; no runtime 365-day fixed-seed run was performed, so terminal-state and profitability claims are explicitly **not** made.
