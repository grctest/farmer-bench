# Field zones — FarmBench individual-entity audit

Audit of the per-field spatial **zone model** (1–6 management zones, each with its own soil,
`yieldPotentialPct`, crop history and stand) for the prompt in
`prompts/plan-prompt/land-07-field-zones.md`.

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29. Source-only: no
`bun test`, no full check chain and no live model provider were run.

## Verdict

**Partially functional**

- **Technical support:** the core zone loop is real and live end to end — define (`define_management_zones`),
  per-zone stand lifecycle (`plantZone` → `advanceAllZones` → `harvestZone`), per-zone settlement
  (`settleZonedHarvest`), zone NAV (`zoneCropValues` → `cropAssetValues`), zoned work orders and the
  zone observation/alert readers all resolve to live callers. Several advertised pieces are only partially
  wired: zone soil truth (`zoneSoils`) never rolls back into `field.soil`, so the soil-quality NAV bucket
  and field-level soil reads ignore per-zone improvements; per-zone spray state (`zoneSpray`) is declared
  and read but never written; per-zone history exists in two stores that diverge on re-plan; and several
  exported helpers have no production caller (`rollupSoilWeighted`, `zoneStandPlanterParity`,
  `microclimateForField`, `rotationPenaltyForZonedStore`, `nutrientMassBalance`).
- **Economic result:** not re-probed. No fixed-seed `realism_v1` run was executed, so no profitability
  claim is made. Source-derived arithmetic does not prove a zone season is profitable or loss-making.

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

