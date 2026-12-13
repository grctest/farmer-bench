# Verification - Grain bin (hopper) / silo

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `crop-operations` (Hauling and storage), `crops`, `land-water` (Farm utilities), `catalog`, `catalog-loaders`, `weather`, `scheduler`, `machinery-labor`, `marketing-channels`, `finance`, `tool-catalog`, `tool-domains`, `tool-plumbing`; plus `AGENTS.md`.
- Recorded context: seed `gb-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only; never used for current status. |

## Where verified

- Opening state: `src/farmbench/engine/scenario.ts` 110-230, 780-830; `src/farmbench/engine/state/storage-state.ts` 11-37.
- Storage engine: `src/farmbench/engine/storage-logistics.ts` - prep 343/654/687/722, capacity 775, wet clocks 809, grain decay 1004, heating 1030/1050/1080, mixing 1239; `src/farmbench/engine/market-system.ts` 530-760; `src/farmbench/engine/drying.ts` 404/647/1193/1331/1773/1865; `src/farmbench/engine/bin-entry.ts` 164-342.
- Quality: `src/farmbench/engine/crop-quality.ts` 1218, 2786; `src/farmbench/engine/agronomy.ts` 2150.
- Infrastructure: `src/farmbench/engine/infrastructure-assets.ts` 837/1190/1205/1482/1680; `src/farmbench/engine/infrastructure-service.ts` 47; `src/farmbench/engine/events.ts` 1190-1204.
- Tools: `src/farmbench/tools/registry/storage.ts` (manage_storage 2340, store_grain 2402, prep 814, entry 1018, aeration 1698), `structures.ts` (sell 176, build 345), `machinery-repair.ts` 646-657, `infrastructure.ts` (register 136, inspect 234, repair 274, status 391/448, flood 818).
- Scoring/observation/invariants: `src/farmbench/engine/observe.ts` 1569-1630, 3336; `src/farmbench/engine/scoring.ts` 454-490, 805-826, 1320; `src/farmbench/engine/state/invariants.ts` 121; `src/farmbench/engine/tick.ts` 87; `src/farmbench/engine/ledger.ts` 147.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played storage year (no run).
- Whether the dispatcher exposes every `manage_storage` action as documented (schema read only).

## Reproducing the arithmetic

- Opening bin sale: `800000 - 3%*800000 (24,000) - 15,000 = 761,000c`; NAV = 800,000c.
- Prep payoff: a 1% nightly shrink difference on a full 1,000 bu bin at 500c/bu is 5,000c/night vs a 2,500c prep.
- Freshness mismatch: prep on day 300; next year day 10 => elapsed 75 days (reported fresh 105) but multiplier returns 1.0 because the year differs.
