# Combine-settings farmer - agentic readiness audit (re-run)

Source-only audit of the harvest-loss-minimalist persona (concave, fan, speed,
header choice, rock avoidance) against current source. No runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** the harvest/settings/header/rock chain is live -
  settings validate against the exported schema, persist into the work-order
  effect, and are priced at completion by `combineLossFromSettings`; header
  mismatch is refused by default and priced only with an explicit override; rock
  ingestion sets a real downtime seam that the machinery Night clears. The main
  gaps: the settings are penalty-only (no setting can beat the no-settings
  default, so minimum ground speed dominates with no work-rate cost), and the
  separate machinery Night loss formula is shadowed and has a percent/fraction
  unit mismatch.
- **Economic viability:** **not established**. Loss, downtime and repair
  channels post to real accounts, but no fixed-seed 365-day run exists in this
  re-run.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-machine-readiness.md](stage-2-machine-readiness.md) | Maintenance, repair, shop, calibration, fuel |
| [stage-3-settings.md](stage-3-settings.md) | Combine settings |
| [stage-4-header-rocks.md](stage-4-header-rocks.md) | Header and rock trap |
| [stage-5-timing.md](stage-5-timing.md) | Work windows, trafficability, frost, skill |
| [stage-6-settlement.md](stage-6-settlement.md) | Lot, ledger, NAV, sale parity |
| [stage-7-profit.md](stage-7-profit.md) | Profit, repeat, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim here is `source-verified` unless stated otherwise.

## Prior-finding status re-derived from source

- V32-01 (combine settings unreachable at validation) - **resolved in current
  source**: the `harvest_field` hand-written schema declares every setting
  (`src/farmbench/tools/registry/field-work.ts:653-688`), the handler parses
  them (`src/farmbench/tools/registry-work-order-harvest.ts:56-160`), and
  settlement consumes the persisted effect
  (`src/farmbench/engine/crop-completion-harvest.ts:834-846`).
- V32-02 (double-count guard) - **verified**: harvest lots are stamped
  `combineLossApplied: true` (`crop-completion-harvest.ts:1321`) and the
  machinery Night pass skips stamped lots
  (`src/farmbench/engine/machinery-system.ts:1593`).
- V32-03 (header mismatch) - **resolved**: incompatible headers are refused at
  order creation (`src/farmbench/engine/harvest.ts#headerMismatchAtOrder`) and
  the priced mismatch requires `mismatchOverride`
  (`registry-work-order-harvest.ts:483-505,822-842`).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |
