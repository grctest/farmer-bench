# Body-condition and reserve farmer — agent readiness audit (v6)

**Persona:** condition watcher. Edge is early warning: BCS scoring and trend, feed/water reserves above the mortality line.
**Assigned prompt:** `prompts/scenario-prompts/66-body-condition-reserve-farmer.md`

**Verdict: Partially functional.**
- Technical support: condition scoring, reserve allocation, shortage tiers, mortality and recovery are all wired into the live Night tick; the per-head tier status is computed but never reaches a public read.
- Economic result: **not established** (source-only; no authorized fixed-seed probe).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365-day horizon, livestock detail resolved to `individual` by `src/farmbench/engine/run-config.ts#resolveLivestockDetail`; `herd` detail paths remain selectable per read. No runtime probe was authorized.
- Docs consumed: all non-test Markdown under `lat.md/` (frontend docs out of scope), root `README.md`, `CHANGELOG.md`.
- Source traced: `animalCareToolEntries` / `livestockToolEntries` / `foundationToolEntries` / forage tools → `track_condition`, `manage_livestock reserves`, `get_herd_status`, `manage_forage` → engine reserves/depth/forage → Night `advanceHerdForTick` → observation → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Scoring | partially functional | [stage-2-scoring.md](stage-2-scoring.md) |
| 3 | Reserves | fully functional | [stage-3-reserves.md](stage-3-reserves.md) |
| 4 | Shortage tiers | partially functional | [stage-4-shortage-tiers.md](stage-4-shortage-tiers.md) |
| 5 | Mortality | fully functional | [stage-5-mortality.md](stage-5-mortality.md) |
| 6 | Recovery | fully functional | [stage-6-recovery.md](stage-6-recovery.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| BC-02 | Medium | Standard `get_herd_status` never exposes worst hunger/thirst tier or affected head count; `herdDetailNutritionStatus`/`nutritionShareAlerts` have no callers outside their module | `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus`, `#nutritionShareAlerts`; `src/farmbench/tools/registry/foundation.ts#herdStatus` |

Resolved / not reproduced in current source: BC-01 (`feed_livestock` is gone; alerts name real tools) and BC-03 (`cullValueCents` applies a condition factor and the cull handler passes persisted herd condition). See [verification.md](verification.md).
