# Verification - 32 delivery enforcement farmer

## Verdict

**Functional with material defects** - 1 High, 5 Medium, 3 Low, 0 Critical. All findings are source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning |
| --- | --- |
| Source-verified (chain) | `file.ts#symbol` plus the live-caller chain. |
| Source-verified (scan) | Reference scan over `src/**/*.ts` or observation modules. |
| Checked-in artifact | `docs/reference/scripted-year-baseline.json`, read as text, not regenerated. |

## What was read

- Design docs: `README.md`; `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/tool-catalog.md`, `lat.md/machinery-labor.md`, `lat.md/scoring.md`, `lat.md/crops.md` (sale sections).
- Source: `src/farmbench/engine/market-system.ts` (enforcement and misses), `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (full `sell_spot` path), `src/farmbench/tools/registry/logistics.ts` (`schedule_delivery`, `haul_load`, `settle_elevator`), `src/farmbench/engine/crop-haul.ts`, `src/farmbench/engine/markets.ts` (`spotQuoteForLot`, `sellSpotLot`), `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/facade.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/runner/scripted.ts`, `src/farmbench/catalog/data/markets/markets.json`.
- Tests read as evidence (not run): `tests/unit/sales-tails-delivery.test.ts`, `tests/unit/engine/physical-delivery-hauling.test.ts`, `tests/unit/contractmarket-fixes-settlement-ticket.test.ts`.

The non-test `lat.md` corpus is about 1.15 MB; this audit read the three focus docs and the directly relevant sections of the others, and grepped all of them for delivery/enforcement references. No claim depends on an unread document.

## What was deliberately not done (batch rules)

- No test runner, no single test file.
- No dispatcher probe, app start or live model provider.
- No `lat check` or full check chain. `lat search` returned no results (no embedding key configured); direct reads were used.
- No source, test, catalog, configuration or `lat.md/` edit.
- No EIO path errors occurred.

## Runtime status

The two fixed-seed runs (default vs enforcement) and the 365-day end-to-end behaviour are **not re-probed**. The checked-in 365-day baseline is seed 1 but asserts nothing about delivery enforcement; the enforced-path tests inject an `elevator` seam and were not executed. [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) lists the acceptance criteria for a future probe.

## Reproducing the findings without running the game

1. Read `deliveryEnforcementEnabled` (`market-system.ts:273-304`) and `hasDeliveryInfrastructure` (`markets-tool-sell-spot.ts:85-105`), then the gate at `:288-293`.
2. Follow the `DELIVERY_REQUIRED` (`:342-360`), booking (`:361-368`) and queue (`:732-744`) branches.
3. Compare `scheduleHaulBooking` (`logistics.ts:608-796`) with the freight posting in `haul_load` (`:1238-1254`).
4. Read the Night miss pass (`market-system.ts:1026-1134`) and the standing writes/reads.
