# Corn header (8-row) — FarmBench individual-entity audit

Source-first audit of the `corn_header_8row` equipment entity for
`prompts/plan-prompt/equipment-32-corn-header-8row.md`, re-derived from the
current tree on 2026-12-29.

## Implementation verdict (2027-01-02)

**Implemented and verified.** Every finding raised by the original audit is now
enforced and covered by regression tests in
`tests/unit/entity-readiness/equipment-corn-header-8row.test.ts` (the new `CH-*`
blocks):

- CH-01 (High): a harvest activation naming a header with no owned, delivered
  fleet record is refused (`UNKNOWN_MACHINE`, `MACHINE_NOT_DELIVERED`,
  `MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP`) and an unowned header no longer
  grants the 6.1 m / 8 kph catalog capacity.
- CH-02 (Medium): additional `kind: 'header'` copies can be purchased/leased
  (second header for capacity); non-header duplicates still return
  `DUPLICATE_EQUIPMENT` naming `sell_machine`.
- CH-03 (Medium): the exported `configure_machine` schema advertises the
  combine-setting and binding keys (combine keys, `machine_id`, `headerId`,
  `crop_id`, `operation`, `attachmentId`, `options`, `mismatchOverride`).
- CH-04 (Medium): one published authority, `COMBINE_SETTING_SAFE_WINDOW` in
  `engine/harvest.ts`, drives both settlement and the machinery status window.
- CH-05 (Medium): lodging is persisted on the crop stand (`CropStand.lodgingPct`)
  by the agronomy tick, decays on dry days, and is read by harvest settlement,
  zone commitment and the pre-commit alert instead of being recomputed from the
  cut day's weather.
- CH-06 (Low): a mounted header adds a 5 % fuel-burn uplift
  (`HEADER_FUEL_DRAW_PCT`).
- CH-07 (Low): documentation-only — the live machine storm path is
  `applyMachineStormDamage` with `lay_up_machine` / `machineStormSheltered`.
- CH-08 (Low): the opening header carries a 0 h service baseline so the 100 h
  clock is meaningful from day 1, and a due header services at Night for the
  quoted cost.

Economic result remains unverified (no fixed-seed 365-day dispatcher probe was
run in this pass); that is a measurement gap, not an outstanding engine defect.
The pre-existing audit narrative below is retained intact as historical
evidence.

## Original audit verdict (2026-12-29 — superseded by the implementation verdict above)

> Retained verbatim as historical audit evidence. As of 2027-01-02 every item
> flagged in this section is implemented and verified (see the Implementation
> verdict above).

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
