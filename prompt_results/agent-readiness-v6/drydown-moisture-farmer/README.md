# Grain dry-down and moisture farmer - agentic readiness audit (re-run)

Source-only audit of the moisture-manager persona (cut timing, drying, aeration
equilibrium, wet-grain risk, moisture-aware sale) against current source. No
runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** moisture truth is state-derived almost everywhere -
  harvest moisture comes from the stand, handling profile, clock, seed and
  climate; aeration air comes from weather and caller overrides are echoed as
  ignored; drying is capacity-planned and once-keyed; Night shrink and silo
  heating post real losses. Gaps: an over-capacity `dry_batch` commits a partial
  dry and charge under a rejection code the agent cannot usefully retry; the
  aeration equilibrium in `get_storage_status` resolves weather differently
  from the aeration tool; aeration can re-wet a lot without stamping a wet
  clock; and `resolveAerationHumidity` remains a dead helper.
- **Economic viability:** **not established**. Fuel, shrink, dockage and
  spoilage channels exist, but no fixed-seed 365-day run exists in this re-run.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-cut-timing.md](stage-2-cut-timing.md) | Harvest cut timing |
| [stage-3-drying.md](stage-3-drying.md) | Drying and storage |
| [stage-4-aeration.md](stage-4-aeration.md) | Aeration and equilibrium |
| [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) | Wet-grain risk |
| [stage-6-sale.md](stage-6-sale.md) | Sale parity |
| [stage-7-profit.md](stage-7-profit.md) | Profit, repeat, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim here is `source-verified` unless stated otherwise.

## Prior-finding status re-derived from source

- V31-01 (`resolveAerationHumidity` has no production caller) - **still open**:
  grep finds only its own definition
  (`src/farmbench/engine/harvest-moisture.ts:323`). The live aeration path
  resolves air in `storageAirForDay`
  (`src/farmbench/engine/storage-logistics.ts:286-322`).
- V31-04 (dryer target/hours rejected by the schema) - **resolved in current
  source**: `targetMoisturePct` and `availableHours` are present in the
  generated `manage_storage` key table
  (`src/farmbench/tools/input-schema-fallbacks.json`) and are read by the
  handler (`src/farmbench/tools/registry/storage.ts:1204-1223`).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |
