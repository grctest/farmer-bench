# Deer vertebrate pressure — FarmBench individual-entity audit

Audit of the single `deer` pressure and its controls for `prompts/plan-prompt/wildlife-01-deer.md`, re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support: Partially functional.** The seeded pressure, threshold, damage-to-yield path, control purchase, observation and invariants all exist and connect. However, the public status/observation/install surface leaks hidden seeded pressure and an exact damage factor, the spatial grid pest-quality channel omits wildlife, and two schema-to-handler mismatches remain.
- **Economic result: Not viable as currently calibrated.** The threshold/payback guard prices a capped exposure-day loss (`0.18 × exposureDays`) that the live per-day quality path never approaches; for corn at maximum deer pressure the live path can remove under 1% of yield while the guard can report up to 18% preventable loss.

## Audit inputs (fixed analysis scenario)

Because no operator authorization was given for a live run, all findings below are **source-verified** or **source-derived arithmetic**, not `runtime-probed`.

| Input | Value |
|---|---|
| Seed | `farmbench-deer-audit-2026` (analysis label only; no dispatcher run) |
| Ruleset | `realism_v1` (the only published ruleset id) |
| Opening scenario | default `buildStartingState` — `F-001`, 40 acres, two strip zones, 1 m `gridRef` |
| Horizon | 365 days × four phases per day |
| Runtime probe | not performed (no operator authorization) |
| Prior reports | none present under `prior/`; `probes/` absent |

## Report contents

- [README.md](README.md) — this index
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md)
- [stage-03-threshold-floor.md](stage-03-threshold-floor.md)
- [stage-04-live-damage.md](stage-04-live-damage.md)
- [stage-05-control-install.md](stage-05-control-install.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings at a glance

| ID | Rank | Summary |
|---|---|---|
| DEER-01 | High | Threshold/payback uses a 0.18 exposure-day cap that the live per-day damage path never approaches; control economics are materially overstated. |
| DEER-02 | High | Public status/observation/install paths fall back to hidden seeded pressure and publish an exact `fieldDamageFactor`. |
| DEER-03 | Medium | The live spatial grid pest-quality channel omits `wildlifeFieldFactor`, creating a parallel quality truth. |
| DEER-04 | Low | `enforcePayback`/`enforce_payback` is admitted by the schema but never read by the handler. |
| DEER-05 | Low | `install_wildlife_control` returns the record id (`WC-…`) under the `controlId` key, overriding the control profile id. |
| DEER-06 | Low | When an all-zero unseamed scout returns `NO_WILDLIFE_OBSERVATION`, its `enablingTool` is always `plant_field`, even on an already-planted out-of-season field; the three wildlife tools declare no required argument alternatives. |
| DEER-07 | Low | `wildlifeTreatmentDecision` substitutes the highest observed target pressure for species missing from a partial observation map, overstating multi-target loss. |

## Evidence classes

- **source-verified** — read directly from the current `src/` and `lat.md/` tree.
- **source-derived arithmetic** — calculated from current source constants/formulas without executing the dispatcher.
- **committed-artifact** — not used to establish current status.
- **runtime-probed** — not used in this audit.
- **historical** — prior report context only; not used for current status.

## Method

1. Read `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, plus the root `README.md` and `CHANGELOG.md`.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys`/`validateToolArgs` → `invokeTool` → handler → engine mutation → tick/settlement → observation → invariants/ledger.
3. Checked every success and rejection path for the three wildlife tools and all cited wildlife symbols.
4. Did not run `bun test`, the full check chain, a live provider, or any fixed-seed dispatcher probe. No source, test, catalog, config or `lat.md/` file was modified.
