# Prompt: crow pressure (FarmBench individual-entity audit)

Source-first audit of `prompts/plan-prompt/wildlife-03-crow.md`. Re-derived from the current tree on 2026-12-30 (window `src/`, `lat.md/`).

## Verdict

**Partially functional** — source-verified. The `crow` vertebrate loop exists end to end: the seeded triangular profile, the threshold floor, the live `wildlifeFieldFactor` damage path into persisted field yield, the control that suppresses it, bounded observations and alerts, and ledger settlement. Two material defects keep it from being fully functional: the payback guard prices a 0.18 annual cap against a per-day 0.025 damage path (so a control is recommended where it can never repay), and the status/install surface exposes hidden seeded pressure and an exact `fieldDamageFactor`.

- Technical support: **Partially functional** — all three tools are exposed, reachable and executed; damage reaches persisted yield and controls suppress it; the payback economics and the hidden-pressure disclosure are wrong.
- Economic result: **not viable for corn/soybean** under the live damage path. Maximum avoidable crow loss is ≈ 379 cents/acre (corn) / 555 cents/acre (soybean) for a full-pressure season against a 3,400 cents/acre netting cost, yet `economicThresholdForSpecies('crow')` returns 0.27 and the install tool refuses below it / recommends above it. On sunflower a separate bird-exposure channel (0.8%/day, cap 30%) can justify netting but is decoupled from seeded crow pressure.

No runtime probe was executed in this pass (no operator authorization). Every behavioural claim below is `source-verified` unless labelled otherwise.

## Recorded persona

| Field | Value |
|---|---|
| Seed | `crow-audit-365` (fixed; any seed is reproducible — draws are stream-addressed) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig`) |
| Opening | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days, one full season (plus a second 365-day season for repeatability) |
| Host crop | `corn` (whole-field path) with `sunflower` checked for the bird-exposure channel |

## Evidence summary

| Check | Result |
|---|---|
| `crow` profile fields (peak 200, spread 100, 40–260, 0.025) | source-verified, matches prompt |
| `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000` | source-verified |
| Observation caps (4 controls, 12 observations, 30-day stale) | source-verified, bounded; control cap unreachable |
| Seeded `wildlife`-stream pressure, no baseline | source-verified |
| Threshold floor live (0.27 for crow) | source-verified; mispriced vs damage |
| Damage reaches persisted yield | source-verified (`fieldPestQuality` → `cropQuality.pestQuality` → `cumulativeQuality` → `biologicalYieldPerAcre`) |
| Control suppresses crow in the same math | source-verified |
| Hidden truth published after a stale sighting | source-verified defect (WLD-CROW-02/03) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md)
- [stage-03-threshold-floor.md](stage-03-threshold-floor.md)
- [stage-04-live-damage.md](stage-04-live-damage.md)
- [stage-05-control-install.md](stage-05-control-install.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Method

- Evidence classes: `source-verified` for every claim; `committed-artifact` only where a committed test/artifact is cited; no `runtime-probed` claim is made.
- Traces follow `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → tick → observation → ledger/NAV → invariants.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.
