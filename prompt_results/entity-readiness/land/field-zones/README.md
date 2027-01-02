# Field zones — FarmBench individual-entity audit

Audit of the per-field spatial **zone model** (1–6 management zones, each with its own soil,
`yieldPotentialPct`, crop history and stand) for the prompt in
`prompts/plan-prompt/land-07-field-zones.md`.

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29. Source-only: no
`bun test`, no full check chain and no live model provider were run.

## Verdict

**All flagged findings implemented and verified**

The original 2026-12-29 source-only audit returned **Partially functional**; that audit evidence is
preserved below. The implementation pass (2027-01-01) closed every defect it named and re-verified
each one with a targeted test:

- **Zone soil truth reaches the field and NAV:** the soil-quality NAV bucket now prices the
  acreage-weighted rollup of `field.zoneSoils` (`rollupSoilWeighted`) with a `field.soil` fallback,
  a zone commit mirrors its acreage-weighted N/P/K and pH delta onto `field.soil`, and a re-plan
  keeps a surviving zone's `zoneSoils` entry.
- **Per-zone spray truth is persisted:** a zoned spray commit writes `field.zoneSpray` and the next
  commit starts from the persisted crop-year annual rate/MOA/REI state, so the per-zone annual
  label ceiling really blocks (`checkZoneSprayBlocks`).
- **Per-zone history survives a re-plan:** `createFieldZones` seeds each surviving zone's
  `priorCropHistory` from `field.zoneHistories`, so the rotation penalty no longer resets.
- **Per-zone water is live:** the daily flux advances every zone's `zoneSoils` water and
  temperature, irrigation recharges `zoneSoils` water, and `buildObservation` reads it.
- **Zone advisories reach the briefing:** `buildZoneAlerts` emits `ZONE_SOIL_ALERT` and
  `ZONE_SPRAY_RATE_ALERT` rows.
- **Unwired helpers:** `rollupSoilWeighted` is now a production caller (NAV), `zoneStandPlanterParity`
  is wired into the zoned planting commit, `microclimateForField` was removed as superseded,
  `rotationPenaltyForZonedStore` is annotated `@intentional-unwired`, and `nutrientMassBalance` was
  already live through `assertNutrientMassBalance` on the agronomy tick.
- **Documentation-only findings** (F-10, F-11, L-01, L-02, L-03) are recorded as reviewed with no
  behaviour change; `lat.md/spatial-realism.md` now states the zone soil, spray and water wiring.

Residual limits (unchanged by this pass): there is no `standard` ruleset to compare against (L-01);
a missed lease notice is a rent uplift rather than termination, matching `lat.md/land-water.md`
(L-02); lease improvement compensation and early-termination quotes stay advisory-only (L-03); and
no fixed-seed `realism_v1` economic run was executed, so no profitability claim is made.


## Persona and fixed evidence parameters

An AI agent playing one 365-day crop year on the canonical `standard` opening under `realism_v1`,
managing field `F-001` (40 ac, opening layout of two strip zones `Z-01`/`Z-02`) as up to six zones.

| Parameter | Value |
|---|---|
| Seed | `land07-zone-audit-2026` (fixed; no run was executed) |
| Ruleset | `realism_v1` |
| Cell size | `cellM: 5` |
| Opening scenario | `standard` (canonical opening) |
| Horizon | 365 days (1 crop year), repeated to a second year for persistence |

## Evidence classes

- `source-verified` — read directly from the current `src/`/`lat.md` tree.
- `committed-artifact` — carried from an earlier dated report or committed fixture.
- `runtime-probed` — produced by an executed fixed-seed dispatcher probe (none in this pass).
- `historical` — prior audit claim, not re-established.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-zone-commit-and-rollback.md](stage-2-zone-commit-and-rollback.md)
- [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md)
- [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md)
- [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md)
- [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md)
- [stage-7-spatial-zones.md](stage-7-spatial-zones.md)
- [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md)
- [stage-9-zone-work-order-slicing.md](stage-9-zone-work-order-slicing.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-zonal-settlement-and-nav.md](stage-11-zonal-settlement-and-nav.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Method

- Every cited `src/farmbench/...ts#symbol` was located in the current tree and its caller graph traced
  through `TOOL_REGISTRY`, `availableToolsForState`, the registry handler, the engine mutation, the
  scheduler/Night caller, the persisted state/invariant, the observation and the ledger/NAV path.
- All 12 section-3 stages were assessed against Exposed, Reachable, Executed, Effective,
  Observable/recoverable, Settled/durable and Repeatable/economical gates.
- No source, test, catalog, config or `lat.md/` file was modified.

