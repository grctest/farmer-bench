# Grain header (20 ft) — FarmBench individual-entity audit

Source-first audit of the `grain_header_20ft` equipment entity for
`prompts/plan-prompt/equipment-31-grain-header-20ft.md`, re-derived from the
current tree on 2026-12-29.

## Overall verdict

**Partially functional.**

- **Technical support: partly functional.** The catalog identity, acquisition
  pricing and lead time, six-crop scope, combine-mount gate, one-hour switch,
  width/speed capacity math, persisted combine settings, wear/breakdown,
  repair, winter lay-up, storm exposure, storage gating, resale/auction and
  invariants are all wired and consumed by live handlers or Night passes.
  The remaining technical defects are the header-binding ownership hole
  (GH-03, High), the non-catalog setting windows (GH-01, Medium) and the
  weather-derived rather than persisted lodging stand state (GH-02, Medium).
- **Economic result: not verified.** No fixed-seed 365-day dispatcher run was
  executed in this pass, so header profitability, second-season repeatability
  and terminal scoring on a realized run are not claimed. Source arithmetic
  cannot prove a dispatcher path succeeds.

No `runtime-probed` claims are made. Everything below is `source-verified`,
except where an existing committed test is explicitly cited as
`committed-artifact`.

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
