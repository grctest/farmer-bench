# Verification - generator auto-transfer (`generator_auto_transfer`)

## What was verified

Every claim in this pack carries one evidence class: **source-verified** (read from current `src/`), **source-derived** (arithmetic or a no-op argument over current source), **committed-artifact** (checked-in artifact or catalog), **runtime-probed** (an executed run - none here), or **historical** (an earlier audit or changelog statement).

This is a source-only audit of the single `generator_auto_transfer` automation asset and the `security` rule it serves. No runtime success is claimed anywhere.

## Fixed audit scenario (recorded, not executed)

| Input | Value | Why |
|---|---|---|
| Seed | `gat-audit-2026` | A fixed seed so any future replay is comparable |
| Ruleset | `realism_v1` | Default of `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | standard `buildStartingState(catalog)` | Year 0, day 1, morning, cash 10,000,000¢, no power seam, no automation assets |
| Horizon | 365 crop days / 1,460 ticks | The benchmark season, four phases a day |

## Probes

**None.** No dispatcher probe was authorized, so every dynamic path is marked *not re-probed*. The operator also forbade tests and the check chain; none were run. The conclusions about dynamic behaviour come from tracing the current source and from committed schema artifacts.

## Source and corpus inspected

Design corpus (read, not modified): the non-test Markdown directly under `lat.md/` - in particular `scheduler.md`, `land-water.md`, `weather.md`, `community-welfare.md`, `environmental-systems.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `invariants.md`, `state-seams.md`, `providers.md` - plus root `README.md` and `CHANGELOG.md`.

Engine source: `automation-profiles.ts`, `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `power-system.ts`, `fuel-pricing.ts`, `infrastructure-assets.ts`, `infrastructure-service.ts`, `events.ts`, `scoring.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `ledger.ts`, `direct-channels.ts`, `tax.ts`, `run-config.ts`, `scenario.ts`, `clock.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `state/invariants-advanced-systems.ts`, `persistence/persisted-json.ts`, `core/ids.ts`.

Tool source: `tools/registry.ts`, `tools/registry/operations.ts`, `tools/registry/infrastructure.ts`, `tools/registry/schema-extras.ts`, `tools/input-schema-fallbacks.ts`, `tools/dry-run.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`.

Committed artifacts: `docs/reference/tools/operations.json`, `operations-5.json`, `operations-7.json`, `operations-8.json`, `machinery-2.json`; `src/farmbench/catalog/data/events/events.json`.

Tests were **read but not run** as design evidence only: `tests/unit/automation-fixes-effects.test.ts`, `tests/unit/engine/enh-automation-rule-assets.test.ts`, `tests/unit/engine/p2-capacity-night-controls.test.ts`, `tests/unit/engine/automation-maintenance.test.ts`, `tests/unit/engine/enh-slice-27b.test.ts`.

Prior reports: the existing pack in this folder was read only for finding IDs and was not carried over. It reported no findings; this audit independently found 17.

## What the evidence can and cannot prove

| Question | Verdict | Basis |
|---|---|---|
| Is the switch registered, profiled and purchasable? | Yes | source-verified |
| Does the purchase install 20 kW/200 L/autoTransfer once and post capital once? | Yes for one asset | source-verified |
| Does backup carry automation during an outage? | Yes on source logic when a generator source is usable and capacity covers load | source-verified; not re-probed |
| Does the `security` rule Night effect change state? | No - it is honestly notice-only; the power seam is the indirect effect | source-verified |
| Does condition decay per executed Night? | Yes, but only through rule execution | source-verified |
| Are service and worn-out bands reachable in a normal 365-day season? | Practically no (90/100 carried outage nights) | source-derived |
| Is the entity profitable? | No on source arithmetic: ~178,000-338,000¢/yr carrying cost vs a few paused automation nights | source-derived; no fixed-seed run executed |
| Does a dispatcher path actually succeed at runtime? | Unknown | not re-probed |

## Limits

- Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.
- Economic figures are arithmetic on published engine constants and catalog probabilities, not a profitable seed. One seed would not establish entity profitability either.
- The committed tool-schema artifacts are dated evidence; where they agree with today's registry logic they corroborate it, but they are not proof of today's runtime output.
- The standard opening state and `realism_v1` ruleset are assumed for all reasoning; other rulesets or opening states could expose different behaviour.
