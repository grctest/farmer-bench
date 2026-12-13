# Verification - Fuel tank / well water system

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `finance`, `events-markets`, `machinery-labor`, `land-water`, `livestock`, `weather`, `scheduler`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `marketing-channels`; plus `AGENTS.md`.
- Recorded context: seed `fs-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only; never used for current status. |

## Where verified

- Opening state: `src/farmbench/engine/scenario.ts` 71-81 (diesel lot), 145-160 (tank/water).
- Fuel: `src/farmbench/engine/machinery.ts` 1454-1582 (`YARD_TANK_CAPACITY_L`, reserve, burn, low-reserve), 1492-1523 (quote); `src/farmbench/engine/fuel-pricing.ts` 15-56 (tiers/fee/delivery); `src/farmbench/tools/registry/machinery-logistics.ts` 1000-1360 (refuel, capacity, schedule, nextMorning); `src/farmbench/engine/machinery-system.ts` 1142-1210 (delivery).
- Water: `src/farmbench/engine/water-operations.ts` 260-600; `src/farmbench/engine/livestock-reserves.ts` 102-116; `src/farmbench/engine/grazing.ts` 470-560; `src/farmbench/engine/livestock-husbandry.ts` 509; `src/farmbench/engine/livestock-tick.ts` 322.
- Infrastructure: `src/farmbench/engine/infrastructure-assets.ts` 1320-1835; `src/farmbench/engine/events.ts` 1190-1230; `src/farmbench/engine/infrastructure-service.ts` 33-76.
- Tools: `src/farmbench/tools/registry/structures.ts` 76-340, 345+; `machinery-repair.ts` 646-657; `infrastructure.ts` 136-900.
- Observation/scoring/invariants: `observe.ts` 3336; `scoring.ts` 454-490, 1320; `state/invariants.ts` 121, 748-835; `tick.ts` 87; `ledger.ts` 147.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played year (no run).
- Whether a sale-then-delivery sequence actually reaches the invariant throw at runtime (source-derived, not probed).

## Reproducing the arithmetic

- Delivered 1,000 L: `1000*(120+15)=135,000`, 5% = 6,750, net 128,250c (128.25c/L).
- Delivered 500 L: `500*135=67,500`, 2% = 1,350, net 66,150c (132.3c/L).
- 100 L: `13,500c` (135c/L).
- Elevator pump: `140c/L`.
- Opening sale: tank `300000 - 9000 - 15000 = 276,000c`; water `500000 - 15000 - 15000 = 470,000c`; NAV 300,000c/500,000c.
