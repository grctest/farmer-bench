# Stage 3 — Advisory separation

**Result: partially functional.** E/R/X/F/O/S gates pass; the repeat /
published-projection gate is partial because the published multi-season
resistance projection has no production caller (WR-01).

The current loop is correctly separated: `agronomy.ts#fieldMoaResistance`
settles *current-season and carried* resistance from completed work orders,
while `pests.ts#projectResistanceTrajectory` is a pure advisory calculator. No
cross-season projection reaches settlement.

## Evidence matrix

| Claim | Source symbol | Caller census | Evidence class |
|---|---|---|---|
| Published multi-season resistance projection exists | `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (1294–1329) | definition only in `src/`; `resistanceFactorAfterSpray` at `:1320` is inside its own loop | source-verified |
| No production caller | `grep projectResistanceTrajectory` across `src/` | only definition; tests at `tests/unit/engine/pests.test.ts:142–159` call it | source-verified |
| Not registered as a tool | `TOOL_REGISTRY` / `providerVisibleTools` | no `get_resistance_trajectory` entry exists | source-verified |
| Current-season resistance settles | `agronomy.ts#fieldMoaResistance` (623–732) | `fieldPestQuality` via `Math.min(0.5, fieldMoaResistance(...))` at `agronomy.ts:1713`; spray gate at `field-work-resistance.ts:256` | source-verified |
| Advisory basis labelling | `observe-alerts.ts` `advisory-projection` / `settlementInput: false` (e.g. `:4000–4002`) | published projections are labelled; `sprayResistance` is `persisted-state` / `settlementInput: true` (`:4045–4046`) | source-verified |
| Weed-seedbank projection is advisory | `soil.ts#projectWeedSeedbank` → `observability.ts:484` and `observe-alerts.ts:2531` | `weedRisk.advisory: true` (`observability.ts:491`) | source-verified |

## Complete trace

- **Exposed:** `projectResistanceTrajectory` is an exported pure engine
  function, not a registered tool; there is no provider-visible schema for it.
  The *weed-seedbank* projection is exposed through `get_field_status`
  (`weedRisk.projection`, 3 seasons) with `advisory: true`.
- **Reachable:** not reachable by an agent — no tool entry calls it.
- **Executed:** no dispatcher path; no state mutation; returns `readonly
  number[]` only.
- **Effective:** zero settlement consequence by design. It does not write
  notices, ledger, inventory or NAV and does not set `settledPestProfileId`.
- **Observable:** the projection is not published anywhere, so an agent cannot
  compare a hypothetical multi-season path with the live per-mode resistance
  (contrast the weed-seedbank projection which *is* published, albeit
  advisory).
- **Settled / durable:** no posting; no snapshot field.
- **Repeatable / economical:** pure and deterministic; a fixed-seed call would
  reproduce `[...]` but no runtime call was made (not probed).

## Finding

**WR-01 (Medium)** — the published multi-season resistance projection is dead
code from the agent's perspective. The prompt calls out exactly this gap: a
projection that never reaches settlement. The current-season path
(`fieldMoaResistance`) is live and settles, so this is not a core-loop blocker;
it is a documented advisory capability that is never surfaced, which is
materially misleading to an agent that expects the published projection to be
available. See `findings-and-fixes.md` for the exact fix and regression cases.

## Resolved since prior audit (do not re-report)

- The premise "all resistance helpers are advisory-only" is stale:
  `fieldMoaResistance` settles resistance from completed work orders and the
  spray gate consumes it. Do not re-report that as an open defect.
