# Prompt: The fuel-tank-and-water-system manager (FarmBench individual-entity audit)

Source-first audit of `prompts/plan-prompt/equipment-37-fuel-tank-and-water-system.md` for the `fuel_tank` and `water_system` fixed utilities. Re-derived from the current tree on 2026-12-29. No source, test, catalog, config or `lat.md/` file was modified.

## Verdict

**Implemented and verified (2027-01-02)** — every finding the original audit raised is now enforced in the shared engine and covered by the entity regression suite (25 tests). The `fuel_tank` structure now gates yard refuel and delivery capacity, `water_system` fails at the shared 20-point threshold and derates supply, opening utilities are repairable through `repair_structure`, `get_structure_status` publishes the net sale quote, stock-water fill carries a published pumping fee and heaters post nightly energy, observations publish the live tank/water status, the water prerequisite names `repair_structure`, the leak notice matches the persisted settlement, and the leak litrel authority is unified. See "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md) for per-finding file and test evidence.

The original audit record below is retained verbatim for history.

### Original audit verdict (2026-12-29, pre-implementation)

**Partially functional** — the two utilities are distinct persisted structures, and the diesel quote ladder, 5 L reserve, next-morning delivery, freeze fraction, heated troughs, storm/flood damage, condition-priced sale, NAV and invariants all have live source paths. Several gates were materially degraded: the yard tank was not gated by the persisted `fuel_tank` (a sold tank could still schedule a delivery and then crash the tick invariant), the water system only failed at condition 0 instead of the shared 20-point failure threshold and its condition did not derate supply, the published `repair_structure` path was blocked for the opening utilities until a loader construct order exists, stock-water fill was free, and the observation freeze readout was stale/persisted rather than weather-derived.

- Technical support: implemented and wired on the main loop, with the gaps above. Evidence was **source-verified** plus a limited in-process source evaluation; no fixed-seed dispatcher probe was executed.
- Economic result: **not re-probed**. No 365-day fixed-seed year was simulated. Source-derived arithmetic only (see [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)).

## Evidence classes used

| Class | Meaning here |
|---|---|
| `source-verified` | Read from the current `src/` tree and traced through live callers. |
| `committed-artifact` | Not used as proof of today's behaviour. |
| `runtime-probed` | Not used. No dispatcher probe was authorized. |
| `in-process source evaluation` | A deterministic in-process call of exported engine functions against `buildStartingState(loadCatalogBundle())` to confirm opening arithmetic and control flow. Not a dispatcher probe. |

## Fixed scenario

- Seed: `farmbench-fuel-tank-water-audit` (used for the deterministic in-process evaluation).
- Ruleset: `standard` (`state.runConfig` default).
- Opening scenario: `buildStartingState(catalog)` — `fuel_tank` 2000 L / condition 80 / 300000c resale (basis 375000c); `water_system` 1 farmstead / condition 70 / 500000c resale (basis 714286c); opening diesel lot `L-001` 1000 L at 120000c in `fuel_tank`; one layer herd `H-001` with `waterReserveL: 0`.
- Horizon: 365 days, 4 phases per day (M/A/E/N).
- Probes: in-process engine calls only; **no live dispatcher run**.

## Report contents

- [verification.md](verification.md) — anchor, schema and caller table.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios.
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-capability-compatibility.md](02-capability-compatibility.md)
- [03-best-worst-conditions.md](03-best-worst-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity.md](05-operation-capacity.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-cold-storm.md](08-winter-cold-storm.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Reality re-derived from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Every material claim is labelled with its evidence class. No claim of runtime success is made.
- `lat.md/finance.md`, `events-markets.md`, `machinery-labor.md`, `land-water.md`, `livestock.md`, `weather.md`, `scheduler.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `marketing-channels.md`, root `README.md` and `CHANGELOG.md` were treated as the design map.
