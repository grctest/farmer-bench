# Verification - 33 elevator buyer ranking farmer

## Verdict

**Functional with material defects** - 0 High, 4 Medium, 3 Low, 0 Critical. All findings are source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning |
| --- | --- |
| Source-verified (chain) | `file.ts#symbol` plus the live-caller chain. |
| Source-verified (scan) | Single-pass reference scan over `src/**/*.ts`. |
| Checked-in artifact | `docs/reference/scripted-year-baseline.json`, read as text, not regenerated. |
| Arithmetic | Published constants in `elevator.ts`, `reputation.ts`, `grade-discounts.ts`. |

## What was read

- Design docs: `README.md`; `lat.md/events-markets.md`, `lat.md/community-welfare.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/scoring.md`, `lat.md/crops.md` (sale sections).
- Source: `src/farmbench/engine/elevator.ts`, `src/farmbench/tools/registry/logistics.ts`, `src/farmbench/engine/competitor-arena.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/engine/facade.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/runner/scripted.ts`, `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/catalog/data/grain-handling/receiving.json`, `src/farmbench/catalog/data/competitors/competitors.json`.
- Tests read as evidence (not run): `tests/unit/engine/physical-delivery-hauling.test.ts`.

The non-test `lat.md` corpus is about 1.15 MB; this audit read the three focus docs and directly relevant sections of the others, and grepped all of them for buyer/elevator/basis references. No claim depends on an unread document.

## What was deliberately not done (batch rules)

- No test runner, no single test file.
- No dispatcher probe, app start or live model provider.
- No `lat check` or full check chain. `lat search` returned no results (no embedding key configured); direct reads were used.
- No source, test, catalog, configuration or `lat.md/` edit.
- No EIO path errors occurred.

## Runtime status

The 365-day fixed-seed ranking behaviour is **not re-probed**. The checked-in 365-day baseline is seed 1 but asserts nothing about ranking; the ranking tests are unit-level and were not executed. [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) lists the acceptance criteria for a future probe.

## Reproducing the findings without running the game

1. Read `elevatorBuyerAlternatives` (`elevator.ts:619-700`) and compare `netRevenueCents` (`:668-675`) with the settlement pipeline (`logistics.ts:1754-1811`).
2. Read `elevatorSlots` (`competitor-arena.ts:103-150`) and `advanceCompetitorArenaState` (`:265-334`).
3. Compare the four capacity readouts (`logistics.ts:154-169`, `foundation.ts:998-1011`, `observe-views.ts:1508-1521`, `logistics.ts:1354-1357`).
4. Trace basis (`logistics.ts:362-391`, `buyer-standing.ts:104-155`, `market-sale-paths.ts:614-628`, `logistics.ts:1808-1811`).
