# Verification - Barn / machine shed

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `land-water` (Farm utilities), `livestock`, `nutrient-herd-detail`, `machinery-labor`, `weather`, `catalog`, `scheduler`, `finance`, `marketing-channels`, `tool-catalog`, `tool-domains`, `tool-plumbing`; plus `AGENTS.md`.
- Recorded context: seed `bs-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only; never used for current status. |

## Where verified

- Opening structures: `src/farmbench/engine/scenario.ts` 119-160; `src/farmbench/engine/state/storage-state.ts` 11-37.
- Infrastructure: `src/farmbench/engine/infrastructure-assets.ts` 122-130 (caps), 1163-1233 (barn/storage failure), 1320-1445 (storm), 1458-1545 (shelter/machine storm), 1680-1835 (flood); `src/farmbench/engine/events.ts` 1190-1230.
- Machinery: `src/farmbench/engine/machinery.ts#applyMachineWear` 301, `#breakdownHazard` 342, `#machineGrounded` 758, `#resaleValueAtCondition` 541, `#auctionRealisedGrossCents` 2032; `src/farmbench/engine/machinery-system.ts` 2442+ cold cover.
- Housing: `src/farmbench/tools/registry/housing.ts` 262-380, 440-510, 685, 737-810, 1095+.
- Tools: `src/farmbench/tools/registry/structures.ts` (sale 100-340, build 345+), `machinery-repair.ts` 646-657, `machinery-logistics.ts` 1550-1990, `infrastructure.ts` 818+.
- Observation/scoring/invariants: `observe.ts` 3336; `scoring.ts` 454-490, 1320; `state/invariants.ts` 121, 722-737; `tick.ts` 87; `ledger.ts` 147.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played year (no run).
- Whether the opening `housings` list is populated by any non-standard scenario (standard scenario has none).

## Reproducing the arithmetic

- Opening sale: barn `2500000 - 75000 - 15000 = 2,410,000c`; shed `2000000 - 60000 - 15000 = 1,925,000c`; NAV carries 2,500,000c / 2,000,000c.
- Barn head capacity at 50 sq ft/head: `2000 / 50 = 40` head; one failed barn removes 20.
- Storm damage: `severity * 40`, capped at 40% per event.
