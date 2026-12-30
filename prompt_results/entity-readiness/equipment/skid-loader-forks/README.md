# Skid loader pallet forks — FarmBench individual-entity audit

Audit of the single `skid_loader_forks` machine (Skid loader pallet forks, 1.2 m
working width, 165,000¢ new, 82,500¢ used, 4,400¢/month lease), distinct from
the base `skid_loader` and its configured states.

Prompt: `prompts/plan-prompt/equipment-41-skid-loader-forks.md`.
Re-derived from current source on 2026-12-29.

## Audit configuration

The following fixed configuration is recorded for any evidence used (no
fixed-seed public-dispatcher run was executed this pass):

- Seed: `farmbench` (dispatcher default literal).
- Ruleset: `realism_v1` (default run provenance).
- Opening scenario: standard 365-day crop-year opening farm on the shipped
  catalog, with no skid loader or loader attachment owned at day 1.
- Horizon: 365 days / 1,460 ticks (four phases per day).

## Overall verdict

**Partially functional** — source-verified.

The attachment is a distinct catalog machine with a working acquisition,
configuration and resale surface, and a construct work-order completion path
that really writes structure condition and resale. It is not fully functional
because the construct gain is a flat +10 condition points independent of work
performed and is additionally capped to one application per structure per crop
year (silently no-op on a repeat), and because the loader suitability /
overload / tip-hazard / misuse mechanics are unreachable through the
provider-visible schema and work-order path. Runtime behaviour was not
re-probed.

- Technical support: **partially supported**. Seven stages trace to live
  handlers and engine writers; stages 4, 3/5 safety gate and 7 observation have
  material gaps.
- Economic result: **not evidenced**. No fixed-seed 365-day dispatch was run,
  and the source shows the construct reward is not priced by work performed;
  generic reference profitability does not establish this attachment's profit.

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` tree this pass.
- `committed-artifact` — existing tests/docs that describe intent; not proof of
  today's behaviour.
- `runtime-probed` — none in this pass.
- `historical` — prior audit notes; used only for finding IDs.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-and-catalog.md](01-identity-and-catalog.md)
- [02-acquisition-and-distinctness.md](02-acquisition-and-distinctness.md)
- [03-configuration-and-mount.md](03-configuration-and-mount.md)
- [04-construction-work-enabled.md](04-construction-work-enabled.md)
- [05-field-conditions-and-wear.md](05-field-conditions-and-wear.md)
- [06-service-repair-and-layup.md](06-service-repair-and-layup.md)
- [07-observation-and-alerts.md](07-observation-and-alerts.md)
- [08-resale-and-nav.md](08-resale-and-nav.md)
- [09-failure-modes-and-recovery.md](09-failure-modes-and-recovery.md)
- [10-profit-invariants-and-repeatability.md](10-profit-invariants-and-repeatability.md)

## Method

- Reality re-derived from current source starting at `TOOL_REGISTRY`,
  `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`.
- No `bun test`, check chain, live provider or state-mutating dispatcher probe
  was run. One static schema-compilation check (`exportToolSchemas` /
  `validateToolArgs`) was run to confirm provider schema closure; it does not
  mutate state.
- Prior report contents were replaced. No `prior/` or `probes/` folders exist
  in this directory.
