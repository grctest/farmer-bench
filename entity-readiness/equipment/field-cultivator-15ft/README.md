# Field cultivator (15 ft) — entity readiness audit (`field_cultivator_15ft`)

Standalone, source-first audit of one tillage implement. Read-only: no source, tests, catalogs, config or `lat.md/` were modified. Dispatcher probes were **not authorized**; all runtime claims are marked `runtime not re-probed`.

## Scope and persona

- **Entity**: `field_cultivator_15ft` ("Field cultivator (15 ft)"), a tractor-mounted T1 `tillage` implement with `till` capability, 150 hp requirement, 4.6 m working width and a 0-day catalog lead (`src/farmbench/catalog/data/equipment.json:329-354`).
- **Ruleset**: `standard` (default leaderboard ruleset; `realism_v1` seams noted where relevant).
- **Opening scenario**: canonical `standard` opening (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`), built from `equipment.starting_fleet` in `src/farmbench/engine/scenario.ts:346-374`.
- **Horizon**: 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR`, `src/farmbench/core/calendar.ts:12`; `SEASON_HORIZON_DAYS`, `src/farmbench/season/manager.ts:8`).
- **Seed**: no dispatcher run executed. Seed 1 is the declared *would-be* probe seed but **no seed-1 profitability or success result is claimed**. Evidence is `source-verified`; published reference numbers are `committed-artifact`; older persona audits are `historical`.

## Overall verdict

**Partially functional.**

- **Technical support**: partially supported. Catalog identity, acquisition, work-order creation, trafficability/no-till gates, fuel posting, wear/breakdown, repair, lay-up, auction, ledger and NAV are wired in current source; but the implement-attachment/horsepower gate is bypassable, there is no cultivation depth or pass-count setting, no seedbed state, no tillage calibration seam, field capacity is not derived from the 4.6 m width, the catalog 600,000¢ resale anchor is not the persisted basis, and the lease-return seam is unwired.
- **Economic result**: **Not verifiable** from a source-only audit. Runtime was not re-probed; no fixed-seed 365-day profitability for this implement is claimed. Source shows real cash costs (fuel, wear, service, repair, lay-up) and a real NAV line, but no direct seedbed/weed-flush NAV credit.

## Stage verdicts

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity, catalog, acquisition | [stage-1-identity-catalog-acquisition.md](stage-1-identity-catalog-acquisition.md) | Partially functional |
| 2 Work enabled & compatibility | [stage-2-work-enabled-compatibility.md](stage-2-work-enabled-compatibility.md) | Partially functional |
| 3 Best/worst field conditions | [stage-3-field-conditions.md](stage-3-field-conditions.md) | Fully functional (source) |
| 4 Settings, depth, calibration | [stage-4-settings-depth-calibration.md](stage-4-settings-depth-calibration.md) | Not functional |
| 5 Operation, capacity, buffers, refuel | [stage-5-operation-capacity-refuel.md](stage-5-operation-capacity-refuel.md) | Partially functional |
| 6 Wear, service, breakdown | [stage-6-wear-service-breakdown.md](stage-6-wear-service-breakdown.md) | Partially functional |
| 7 Repair and parts | [stage-7-repair-parts.md](stage-7-repair-parts.md) | Partially functional |
| 8 Winter lay-up and cold start | [stage-8-layup-cold-start.md](stage-8-layup-cold-start.md) | Partially functional |
| 9 Crop-enterprise interaction | [stage-9-crop-interaction.md](stage-9-crop-interaction.md) | Partially functional |
| 10 Resale, auction, NAV | [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md) | Partially functional |
| 11 Failure modes & recovery | [stage-11-failure-recovery.md](stage-11-failure-recovery.md) | Partially functional |
| 12 Profit, invariants, repeatability | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Not verifiable |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (C/H/M/L), each with exact fix plus positive and negative regression scenarios.
- [verification.md](verification.md) — what was checked, evidence classes, authorization statement, and remaining verification gaps.

## Finding counts

Critical **0**, High **5**, Medium **6**, Low **3** (14 total). Top findings: `FC-01` (attachment/hp bypass), `FC-02` (no depth/pass setting or seedbed state), `FC-03` (600,000¢ anchor not engine basis), `FC-04` (lease return unwired), `FC-14` (single-machine binding — tractor/implement chain unmodeled).
