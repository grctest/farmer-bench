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

**Functional** — source-verified and runtime-tested (2026-01-02).

All eight findings (`F-SLF-01`..`F-SLF-08`) are implemented and covered by
targeted tests. The attachment now has a distinct catalog identity, a
no-phantom-tank acquisition path, a loader suitability/overload/misuse gate
reachable from the public schema, a work-priced construct condition gain,
coded reporting when a construct is capped, service/attachment state in
observation, accurate fuel-burn status naming, catalog-authoritative
suitability and a closed `buy_machine` schema that admits `recommendationId`.

- Technical support: **supported**. Every previously missing stage now traces
  to live handlers/engine writers and passes its regression.
- Economic result: **partially evidenced**. The construct reward is priced by
  worked acres, but no fixed-seed 365-day dispatch was run in this pass, so
  end-to-end profitability of the attachment remains unproven.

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
- Targeted `bun test` regressions were run for the implemented findings in
  `tests/unit/entity-readiness/equipment-skid-loader-forks-implementation.test.ts`
  (12 pass / 0 fail), plus `equipment-skid-loader-implementation.test.ts`
  (23 pass / 0 fail) and `equipment-skid-loader-bucket.test.ts`
  (8 pass / 0 fail). No whole-repo check chain or live provider was run.
- Static schema checks (`exportToolSchemas` / `validateToolArgs`) confirmed the
  closed provider schemas after the fixes.
- Prior report contents were replaced. No `prior/` or `probes/` folders exist
  in this directory.
