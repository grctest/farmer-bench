# Agent readiness audit — The compaction-and-trafficability farmer

Audit of FarmBench under the narrow **soil-structure guardian** strategy, per
`prompts/scenario-prompts/59-compaction-trafficability-farmer.md`. This is a
**source-only** audit of the current codebase: no tests, no test harness, no
check chain, no live model/provider and no fixed-seed dispatcher probe were
run. Runtime behaviour was **not re-probed**; every material claim below is
labelled **source-verified**, **committed-artifact**, **historical** or
**not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support — Partially functional.** All seven stages have a live
  public-tool → handler → engine → Night/scoring path: the observation reads,
  wait-or-go gates, tile installation/blocking/blowout/repair, tillage-policy
  settlement, compaction persistence and yield drag, smoke/lightning work
  windows, and ledger/NAV settlement are wired. Two material defects remain:
  **CT-01** — trafficability is not governed by one shared gate, so drainage
  reopening is honoured by `field.trafficable` consumers but ignored by
  `plant_field` and generic `start_work_order` booking; and **CT-02** —
  `trafficOverride:true` has no capability or variance prerequisite. Two Low
  drift findings (CT-04, CT-05) are also open. No core-loop crash, money mint,
  state-corruption path or harness fault was found by source inspection.
- **Economic viability — Not verifiable** from source or committed artifacts.
  No compaction-trafficability persona profitability artifact exists. The
  committed reference year is unprofitable on all three committed seeds
  (`1`, `2`, `3`), and generic or seed-specific profitability would not prove
  this persona in any case. Compaction relief is a **book-only NAV adjustment**
  (forced-liquidation haircut `0`), so soil-structure recovery cannot be sold
  for cash directly. Runtime was not re-probed.

## Evidence provenance (recorded in every artifact)

| Field | Value | Evidence class |
|---|---|---|
| `seed` | Not runtime-probed. A fixed seed such as `--seed 1` was **not** dispatched (operator forbade probes/live provider). Committed reference attempts use seeds `1`, `2`, `3` (all `profitable: false`, `docs/reference/scripted-year-baseline.json`). | not re-probed / committed-artifact |
| `rulesetId` | `realism_v1` — the sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig` and `src/farmbench/runner/run-provenance.ts` force it. | source-verified |
| Opening scenario | `standard` — `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` (`'standard'`); `src/farmbench/engine/scenario.ts#buildStartingState` seeds one 40-acre field `F-001` with `trafficable: true`. | source-verified |
| Active domains | `observe`, `field_work`, `scheduler`, `operations`, `water`, `finance`, `markets`; work windows are an **opt-in** `extendedSystems.workWindow` seam (`enableWorkWindows`). | source-verified |
| Horizon | 365 days / 1,460 ticks / 4 phases per day — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`, `#PHASES_PER_DAY`; `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`. | source-verified |
| Runtime behavior | Not re-probed (no tests, no dispatcher probe, no live provider). Impossibility/gate derivations are source-arithmetic only. | not re-probed |

## Reading order

| Document | Section-3 stage | Scope |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1. Orientation | `get_field_status`, `get_drainage_risk`, `get_field_microclimate`; observation vs scheduler gate |
| [02-wait-or-go.md](02-wait-or-go.md) | 2. Wait-or-go | `plant_field`, `harvest_field`, `spray_field`, `start_work_order`, `trafficOverride`, `activate_work_order`/resume |
| [03-drainage-assist.md](03-drainage-assist.md) | 3. Drainage assist | `install_tile`, `manage_water_ops` outlet/block/unblock, `repair_tile`, blowout cycle |
| [04-tillage-interaction.md](04-tillage-interaction.md) | 4. Tillage interaction | `set_tillage_system`, `start_work_order operation=till`, no-till refusal, residue/fuel/compaction |
| [05-compaction-pricing.md](05-compaction-pricing.md) | 5. Compaction pricing | `compactionUplift`, `compactionYieldFactor`, `soilGradingQualityFactor`, persistence vs price |
| [06-windows.md](06-windows.md) | 6. Windows | `manage_work_windows`, `get_field_microclimate`, work-window Night cache, smoke/lightning |
| [07-profit.md](07-profit.md) | 7. Profit | Settlement chain, persona economics, repeatability, year boundary, terminal invariants |
| [findings-and-fixes.md](findings-and-fixes.md) | All | Ranked findings with exact file/symbol fixes and regression scenarios |
| [verification.md](verification.md) | All | Method, evidence classes, doc/source inventory, resolved-since-prior-audit |

## Findings summary

| ID | Severity | Title | Status |
|---|---|---|---|
| CT-01 | High | No single shared trafficability gate; drainage reopening ignored by `plant_field` and `start_work_order` booking | Still open (re-derived; prior audit rated Medium, escalated — see finding) |
| CT-02 | Medium | `trafficOverride:true` has no capability/variance prerequisite | Still open (re-derived) |
| CT-04 | Low | `compactionUplift` "advisory, not read by settlement" comment contradicts live callers | Open (source-verified) |
| CT-05 | Low | `field.trafficOverride` is read by agronomy but never written | Open (source-verified) |

## Resolved since prior audit

- **CT-03 — resolved (source-verified).** `applyTileBlowout` has a live
  Night/field caller in `src/farmbench/engine/agronomy-field-weather.ts`
  (`settleFieldWeatherAndSoil`, ~L170–248): it applies the blowout, emits a
  single deduped `NOTICE-TILE-BLOWOUT-<field>-<year>-<day>` notice with code
  `TILE_BLOWOUT`, and queues a `repair_tile` work order. `repairTileBlowout`
  lives in `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` (L592) and
  is called by `tools/registry/infrastructure.ts#repair_tile` (L1044–1130) and
  `engine/crop-interventions.ts#applyTileRepairCompletion` (L178–214).
- The prior audit's shared-wetness gate between `isTrafficable` and
  `soilTrafficabilityReason` is **confirmed current**: both consult
  `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and
  `TRAFFICABILITY_MAX_WFPS = 0.75` (`src/farmbench/engine/soil.ts#soilTrafficabilityReason`
  L466–476). That part of the gate is consistent; CT-01 concerns the *set of
  callers*, not the wetness threshold itself.
