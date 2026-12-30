# Corn header (8-row) — FarmBench individual-entity audit

Source-first audit of the `corn_header_8row` equipment entity for
`prompts/plan-prompt/equipment-32-corn-header-8row.md`, re-derived from the
current tree on 2026-12-29.

## Overall verdict

**Partially functional.**

- **Technical support: partly functional.** Catalog identity, price tiers and
  7-day lead, combine-only mount, four-crop scope (`corn`, `corn_early`,
  `sorghum`, `sunflower`), one-hour header switch, 6.1 m / 8 kph capacity math,
  persisted combine settings, wear / breakdown / grounding, repair-as-time,
  winter lay-up and cold exposure, storm/flood exposure, storage gating, the
  acknowledged 18% soybean mismatch loss, resale / auction pricing and
  invariants are all wired to live handlers or Night passes.
  The remaining technical defects are the unowned-header binding hole
  (CH-01, High), the unavailable standard-run acquisition path while the
  opening header is owned (CH-02, Medium), the `configure_machine` provider
  schema omitting combine-setting fields (CH-03, Medium), hardcoded / diverging
  combine-setting windows (CH-04, Medium) and weather-derived rather than
  persisted lodging state (CH-05, Medium). Low-severity items cover header
  load in fuel burn (CH-06), the storm helper named by the prompt (CH-07) and
  the Night-action service model (CH-08).
- **Economic result: not verified.** No fixed-seed 365-day dispatcher run was
  executed in this pass, so header profitability, second-season repeatability
  and terminal scoring on a realized run are not claimed. Source arithmetic
  cannot prove a dispatcher path succeeds.

No `runtime-probed` claims are made. All stage claims are `source-verified`
except where an existing committed test is explicitly cited as
`committed-artifact`.

## Audit configuration recorded for any future probe

- Seed: `corn-header-8row-audit-1`
- Ruleset: `standard`
- Opening scenario: `standard` (40-acre F-001 lease, 10,000,000¢ opening cash,
  opening fleet includes `combine_class7`, `grain_header_20ft` and
  `corn_header_8row` at condition 60 with 700,000¢ persisted resale)
- Horizon: 365 days (730 days for two-season repeatability)
- Probe status: **not run** (no operator authorization; fixed-seed public
  dispatcher probe is optional and was not performed)

## Report contents

- [verification.md](verification.md) — source and documentation anchor check
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regressions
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
- Followed `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler / Night → observation →
  ledger / scoring → invariants.
- Evidence classes used: `source-verified` (current tree), `committed-artifact`
  (existing tests under `tests/`), `historical` (none relied on for current
  status). No `runtime-probed` evidence.
- Existing `prior/` and `probes/` directories (if added later) were not touched.
