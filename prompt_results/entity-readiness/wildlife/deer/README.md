# Deer vertebrate pressure — FarmBench individual-entity audit

Audit of the single `deer` pressure and its controls for `prompts/plan-prompt/wildlife-01-deer.md`, re-derived from current source on 2026-12-29.

## Verdict

**Fully implemented** (post-implementation, 2026-01-02). All seven findings (DEER-01..DEER-07) are implemented and verified by targeted tests.

- **Technical support: Functional.** The seeded pressure, threshold, damage-to-yield path, control purchase, observation and invariants all exist and connect. The public status/observation/install surface no longer leaks hidden seeded pressure or an exact damage factor (fresh noisy sightings only), the spatial grid pest-quality channel now shares `wildlifeFieldFactor`, and the schema-to-handler mismatches are resolved.
- **Economic result: Calibrated to the live damage path.** The threshold/payback guard now prices the same integrated season loss the live per-day quality path settles, rather than the old naive `0.18 × exposureDays` cap. At attainable pressures for corn the guard no longer advertises an 18% preventable loss.
- **Original audit verdict (2026-12-29, preserved):** *Partially functional; economic result not viable as calibrated.* The three High/Medium defects and four Low defects it listed are resolved; see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md).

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
