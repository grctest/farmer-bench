# Bee-foraging-weather farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 32 against current source at commit `b22a8a34`. Narrow lens: rain, wind and temperature gate bee flight and nectar collection, directly cutting honey gain. Crops for sale, cattle, poultry and greenhouses are out of scope; pollination contracts are in scope only where a crop field is required.

**Evidence labels**

- `source-verified` — checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — fixed-seed dispatcher/lifecycle probe executed. **None re-executed in this re-run**; no live model provider invoked.

## Verdict

Weather-gated foraging is **live and consequential**: `forageIndex` is consulted by the daily honey-gain mutation, the temperature bands are ordered and calibrated, rain/wind/temperature suppress nectar, pollinator weather reaches settlement through one canonical factor, and observation surfaces the index. Residuals are dead-code hygiene, a stale comment, and documentation of floors/grade.

**Current open finding count: 5** (1 MEDIUM, 4 LOW). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_apiary_quality` / observation expose weather, forage index and hives. Works. |
| 2. Placement | [stage-2-placement.md](stage-2-placement.md) | Siting and bloom set a persisted nectar baseline. Works. |
| 3. Flight gating | [stage-3-flight-gating.md](stage-3-flight-gating.md) | `forageIndex` bands live and ordered. Works; stale comment LOW. |
| 4. Nectar collection | [stage-4-nectar-collection.md](stage-4-nectar-collection.md) | Daily honey gain rises/falls with weather via one live index. Works. |
| 5. Pollination overlap | [stage-5-pollination-overlap.md](stage-5-pollination-overlap.md) | Canonical weather factor live; cited helper is dead. |
| 6. Harvest and grade | [stage-6-harvest-and-grade.md](stage-6-harvest-and-grade.md) | Quantity and cash react to weather; grade does not. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired `foraging` vs `confined` lens exists. |

## Previously reported, now fixed

- **None of the prior findings were resolved by recent fixes.** All five remain open, though the live pollination path is healthy through a different helper (`canonicalPollinationFactor`) than the prompt cites. Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
