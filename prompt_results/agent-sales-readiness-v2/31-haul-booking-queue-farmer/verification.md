# Verification - 31 haul booking queue farmer

## Verdict

**Functional with material defects** - 0 High, 6 Medium, 4 Low, 0 Critical. All findings are source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning |
| --- | --- |
| Source-verified (chain) | `file.ts#symbol` plus the live-caller chain from a registered tool or Night tick. |
| Source-verified (scan) | Single-pass reference scan over `src/**/*.ts`. |
| Checked-in artifact | `docs/reference/scripted-year-baseline.json`, read as text and not regenerated. |
| Arithmetic | Pure arithmetic over published constants (`elevator.ts`, `competitor-arena.ts`, `reputation.ts`). |

## What was read

- Design docs: `README.md`; `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/scoring.md`, `lat.md/crops.md` (sale sections), `lat.md/runner-scripts.md`.
- Source: `src/farmbench/tools/registry/logistics.ts` (haul booking, haul, settle, matrix), `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/crop-haul.ts`, `src/farmbench/engine/competitor-arena.ts`, `src/farmbench/engine/market-system.ts` (delivery misses and Night), `src/farmbench/engine/direct-channels.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/observe-views.ts` (sales and elevator slices), `src/farmbench/tools/registry/foundation.ts` (`get_elevator_slots`), `src/farmbench/tools/registry/market-channels.ts` (`get_market_standing`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/runner/scripted.ts`, `src/farmbench/catalog/data/grain-handling/receiving.json`, `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/catalog/data/competitors/competitors.json`, `src/farmbench/catalog/data/equipment.json`.
- Tests read as evidence (not run): `tests/unit/contractmarket-fixes-elevator-slots.test.ts`, `tests/unit/sales-tails-delivery.test.ts`.

The non-test `lat.md` corpus is about 1.15 MB; this audit read the three focus docs plus the directly relevant sections of the rest and grepped all of them for haul/elevator/slot/queue references. No claim depends on an unread document.

## What was deliberately not done (batch rules)

- No test runner (`bun test`, `vitest`, `npm test`), not even one file.
- No dispatcher probe, app start or live model provider.
- No `lat check` or full check chain. `lat search` returned no results (no embedding key configured); direct reads were used.
- No source, test, catalog, configuration or `lat.md/` edit.
- No EIO path errors occurred, so no path was skipped for that reason.

## Runtime status

The 365-day, fixed-seed end-to-end behaviour is **not re-probed**. The checked-in reference baseline is seed 1 and 365 days, but it asserts nothing about slot caps, queue deferral or missed-window standing; the unit tests that do cover those are single-call and were not executed. [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) lists the acceptance criteria a future probe must satisfy.

## Reproducing the findings without running the game

1. Compare `remainingReceivingBu` (`logistics.ts:154-169`), `get_elevator_slots` (`foundation.ts:994-1013`), the observation slice (`observe-views.ts:1508-1521`) and the booking gate (`logistics.ts:1354-1357`).
2. Follow `elevatorQueueThroughput` (`elevator.ts:579-616`) into `settle_elevator`'s deferred gate (`logistics.ts:1618-1632`) and the queue post (`:1946-1966`).
3. Read the two loops in `applyDeliveryWindowMisses` (`market-system.ts:1070-1097`) to see the marker net to zero.
4. Map every standing write and read (`market-system.ts`, `logistics.ts`, `markets.ts`, `buyer-standing.ts`, `direct-channels.ts`, `reputation.ts`).
5. Compare `haulLoadGate`'s 56 lb/bu conversion (`crop-haul.ts:412-423`) with the catalog test weights.
