# Grain header (20 ft) — FarmBench individual-entity audit

Source-first audit of the `grain_header_20ft` equipment entity for
`prompts/plan-prompt/equipment-31-grain-header-20ft.md`, re-derived from the
current tree on 2026-12-29.

## Overall verdict

**Fully functional (technical support); economic result not runtime-verified.**

- **Technical support: fully functional.** Every technical defect raised by the
  original audit is now implemented and covered by a regression test:
  the header-binding ownership hole (GH-03) is closed at activation, capacity
  planning and machine capability; combine setting windows are a single
  published authority read by the loss model (GH-01, GHA-02); lodging is a
  persisted stand condition read at settlement and in alerts (GH-02); a mounted
  header raises the fuel weight uplift (GHA-01); and the storm/service model is
  documented against the live callers (GHA-03, GHA-04). See the appended
  **Implementation status** section in
  [findings-and-fixes.md](findings-and-fixes.md) for file/symbol evidence and
  the exact regression tests.
- **Economic result: not verified.** No fixed-seed 365-day dispatcher run was
  executed in this pass, so header profitability, second-season repeatability
  and terminal scoring on a realized run are not claimed. Source arithmetic
  cannot prove a dispatcher path succeeds.

No `runtime-probed` 365-day economic claims are made. The entity-readiness
regressions under `tests/unit/entity-readiness/` were executed on the current
tree and pass.

## Audit configuration recorded for any future probe

- Seed: `grain-header-20ft-audit-1`
- Ruleset: `standard`
- Opening scenario: `standard` (40-acre F-001 lease, $100,000 opening cash,
  opening fleet including `combine_class7` and `grain_header_20ft` at
  condition 60)
- Horizon: 365 days (two seasons = 730 days for repeatability)
- Probe status: **not run** (no operator authorization; fixed-seed probe is
  optional and was not performed)

## Report contents

- [verification.md](verification.md) — source and documentation anchor check
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Read all non-test `lat.md/` Markdown, root `README.md` and `CHANGELOG.md`
  before touching source.
- Followed `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/scoring → invariants.
- Evidence classes used: `source-verified` (current tree), `committed-artifact`
  (existing tests under `tests/`), `historical` (nothing relied on for current
  status). No `runtime-probed` evidence.
- Existing `prior/` and `probes/` directories (if later added) were not touched.
