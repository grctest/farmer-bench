# Verification - `security_camera`

## Method

This audit is source-first: current code and the current `lat.md/` design docs
were read before any prior report; no prior audit report was consulted to
establish status. Every material claim is labelled **source-verified**,
**committed-artifact**, **runtime-probed** or **historical**. There is no
runtime-probed claim in this audit.

Nothing was run: no `bun test`, no golden tests, no check chain, no live model
provider, no public-dispatcher probe (the prompt allows a dispatcher probe only
with explicit operator authorization, which was not present). No source, test,
catalog, configuration or `lat.md/` file was modified. The only writes are in
this output directory.

## Fixed record

| Item | Value |
|---|---|
| Seed | `farmbench` (`runNightAutomations` default; documented fallback seed) |
| Ruleset | `realism_v1` (`resolveRunConfig`) |
| Difficulty / observability | standard / full |
| Opening scenario | standard opening (10,000,000¢ starting cash from the run-modes catalog), no perturbation |
| Horizon | 365 days / 1,460 ticks / 4 phases per day |
| Runtime | not re-probed |

## Design documents

Read in full: `lat.md/scheduler.md`, `lat.md/land-water.md`,
`lat.md/finance-night.md`, `lat.md/enterprise-economics.md`,
`lat.md/scoring.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md`,
`lat.md/community-welfare.md`, `lat.md/tool-plumbing.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `README.md`.

Searched for the entity's symbols (`security_camera`, automation asset, theft,
power, NAV, service): the other non-test files directly under `lat.md/`, plus
`CHANGELOG.md` (historical only). `machinery-labor.md`'s "Automation and energy
entities" section was read directly. No camera-specific requirement was found
outside `scheduler.md`, `land-water.md`, `finance-night.md` and `scoring.md`.

## Source files read

Engine: `automation-profiles.ts`, `automation-assets.ts`, `automation.ts`,
`automation-effects.ts`, `farm-security.ts`, `power-system.ts`,
`finance/transfers-night.ts`, `finance-system.ts`, `tick.ts`, `events.ts`,
`scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`,
`scheduler/index.ts`, `scheduler/capacity.ts`, `state/advanced-systems-state.ts`,
`state/invariants.ts`, `state/invariants-advanced-systems.ts`,
`state/invariants-extra.ts`, `run-config.ts`, `ids.ts`, `upkeep.ts`.

Tools/runner: `tools/registry/operations.ts`, `tools/registry/farm-security.ts`,
`tools/registry/infrastructure.ts`, `tools/registry.ts`,
`tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ its JSON),
`tools/registry/schema-extras.ts`, `runner/tool-validation.ts`,
`runner/dispatcher.ts`.

Catalog: `catalog/data/events/events.json`, `catalog/data/run-modes/modes.json`.

## Verified facts (spot list)

- `AUTOMATION_ASSET_PROFILES.security_camera` is exactly 400,000¢ / 30,000¢ /
  0.5 kW / 0.1 h saved / 0 h required / min scale 0 / `security`.
- `MAX_AUTOMATION_ASSETS = 20`; `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10`.
- `CAMERA_LOSS_SHARE = 0.25`; factor order camera → controls → patrol →
  exposure → clamp `[0.05, 1]`.
- `installedSecurityCameras` requires `conditionPct > 0 && powerAvailable`.
- Wear is 1 point per executed asset per Night, single caller
  `automation.ts:258`.
- The camera effect returns the input state plus one note.
- Theft triggers every standard year on a seeded day (no probability draw).
- Theft severity from the catalog is `low` → 2,500¢ base.
- `automationAssets` is one NAV bucket, condition-scaled, separate from the
  equipment ledger account.
- `sell_automation` exists and is condition-priced; no automation collateral
  path exists.
- `automationServiceObservation`, `automationAssetConditionAlerts` and
  `lowGeneratorReserveAlert` have live tool and observation callers.

## Prompt-claim corrections

| Prompt claim | Correction |
|---|---|
| "`useAutomationAsset` is called at `automation.ts:256`" | The symbol exists; the call is at line 258. Line drift only. |
| "`automationServiceObservation`/`automationAssetConditionAlerts` and `lowGeneratorReserveAlert` appear to have test-only callers" | **Refuted** from source: `operations.ts:917-918, 1017`, `observe-views.ts:2707, 5035, 5080`. |
| "C-F1 (camera condition never decays) is resolved" | Confirmed for rule-bound, powered cameras; an unbound or unpowered camera still never wears (SC-01). |
| "a second camera adds nothing to the share" | True (boolean share); additionally a second camera *can* be bought when the two carry different `linkedId`s (SC-05). |
| "A-F1 (`generatedKwh` schema) resolved" | Confirmed: `get_power_status` declares `generatedKwh` and validates it. |
| "A-F3 (no resale path) resolved" | Confirmed: `sell_automation` is registered. |
| "theft night applies deterrence from serviced, powered cameras" | True, but not from *executed* or *bound* cameras (SC-01), and condition does not scale the share (SC-04). |

## Evidence limits

- No runtime behaviour was observed. In particular: the 365-day run, the
  second season, the theft event on a real seed, the Night execution order,
  and `assertStateInvariants` on a camera state are reasoned from source, not
  executed.
- The theft event's annual firing is derived from the source under the
  standard difficulty multiplier; a different `shockFrequencyMultiplier` of 0
  would suppress it.
- Economic figures are arithmetic over published constants, not a scored run.
- Prior reports may contain related finding ids; none were used here.

## Reconciliation summary

One camera, day-1 purchase, 365-day horizon, published constants only:

| | Bound rule | Unbound |
|---|---|---|
| Capital | 400,000¢ | 400,000¢ |
| Maintenance + repairs in year 1 | 30,000 + 90,000¢ | 30,000¢ |
| Condition at day 365 | 35% | 100% |
| Theft deterrence | ≤ 1,875¢ | ≤ 1,875¢ |
| Labour capacity (not cash) | 65,700¢ equivalent | 65,700¢ equivalent |
| Net on cash + deterrence | −118,125¢ | −28,125¢ |
| Net with capacity valued | −52,425¢ | +37,575¢ (from a mispaid credit, SC-03) |

The capital is recoverable by resale at condition; the recurring economics are
negative.
