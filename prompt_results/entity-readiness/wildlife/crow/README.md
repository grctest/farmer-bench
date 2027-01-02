# Prompt: crow pressure (FarmBench individual-entity audit)

Source-first audit of `prompts/plan-prompt/wildlife-03-crow.md`. Re-derived from the current tree on 2026-12-30 (window `src/`, `lat.md/`).

## Verdict

**Fully functional** — source-verified and regression-tested after remediation (2026-01-02).

The `crow` vertebrate loop (seeded triangular profile, threshold floor, live `wildlifeFieldFactor` damage path into persisted yield, suppressing control, bounded observations and alerts, ledger settlement) is exposed, reachable, effective, observable, settled and repeatable. All eleven audit findings (WLD-CROW-01..11) are implemented and verified in `findings-and-fixes.md#implementation-status`; no finding is blocked or deferred. The payback guard now prices the same integrated season loss the damage path applies, the status/observation surface publishes only sighting-derived damage figures, and the stale-sighting and alert hints are corrected.

Economic result: **not viable for corn/soybean under the live damage path**. With the corrected pricing, no published control repays at catalog crop values on the documented damage band, so payback-gated installs refuse and recommendations report `treat: false`; netting remains justified on sunflower only through the separate mature-stand bird-exposure channel.

Original audit verdict (pre-remediation, kept as evidence):

**Partially functional** — source-verified. The `crow` vertebrate loop exists end to end: the seeded triangular profile, the threshold floor, the live `wildlifeFieldFactor` damage path into persisted field yield, the control that suppresses it, bounded observations and alerts, and ledger settlement. Two material defects keep it from being fully functional: the payback guard prices a 0.18 annual cap against a per-day 0.025 damage path (so a control is recommended where it can never repay), and the status/install surface exposes hidden seeded pressure and an exact `fieldDamageFactor`.

- Technical support (post-remediation): **Fully functional** — all three tools exposed, reachable and executed; damage reaches persisted yield and controls suppress it; payback economics and hidden-pressure disclosure corrected.
- Economic result: **not viable for corn/soybean** under the live damage path. With the corrected model, the season loss a full-pressure crow season removes is ≈ 0.07–0.09% of crop value (well below the 3,400 cents/acre netting cost), and `economicThresholdForSpecies('crow')` publishes an unattainable (> 1) break-even pressure instead of 0.27. Sunflower bird loss remains the separate mature-stand exposure channel (0.8%/day, cap 30%), reduced by bird netting.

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
