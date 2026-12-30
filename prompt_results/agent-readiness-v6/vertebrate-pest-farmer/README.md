# The vertebrate-pest farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/62-vertebrate-pest-farmer.md`, re-derived from current `src/` and `lat.md/` on 2026-12-29.

## Overall verdict

**Partially functional** — the vertebrate exclusion loop is exposed, reachable, executed and effective in current source (`scout_wildlife` / `install_wildlife_control` / `get_wildlife_status` → ledger → field wildlife seam → `fieldPestQuality` → harvest quality → alerts → Night crop-damage complaints), but source-verified defects remain on the public contract and the status read. Runtime behaviour was **not re-probed**.

- **Technical support**: Partially functional — loop present and live; findings M-62-1, VP-62-1 … VP-62-7 open.
- **Economic result**: not established. No fixed-seed 365-day dispatcher run was authorised or executed; the arithmetic in [07-profit.md](07-profit.md) is a source-derived sensitivity check only and makes no profitability claim.
- **Resolved since the prior audit**: M-62-2 (treatment-decision fields and the control catalogue are published; stale status pressure is nulled through `freshWildlifeObservation`). Confirmed against current source, not re-reported.

## Run record

| Item | Value |
|---|---|
| Seed | not run — no fixed-seed dispatcher probe was executed |
| Ruleset | `standard` (365-day horizon, 1,460 ticks; zones/grid disabled) |
| Opening scenario | `buildStartingState` default: one 40-acre field `F-001` (two strip zones), fallow at day 1 / year 0 / morning; cash 10,000,000¢; lease + standard fleet |
| Horizon | 365 days (`DAYS_PER_CROP_YEAR`), 4 phases/day (`PHASES_PER_DAY`) |
| Persona assumption | an AI agent that scouts vertebrate pressure, installs matched exclusion / netting / repellent / rodent controls, watches decay and re-installs; no insect spraying, trading, or livestock |
| Runtime probe | none — all findings marked not re-probed |

## Evidence classes

- **source-verified** — read from current source during this pass; every finding and trace below.
- **committed-artifact** — used only as historical leads (a prior report is dated evidence, never proof of current behaviour).
- **runtime-probed** — none.
- **historical** — prior audit IDs (M-62-*) used only to label the still-open item and confirm resolved items.

## Findings summary

| Id | Severity | Summary | Status |
|---|---|---|---|
| M-62-1 | Medium | A paid scouting observation activates seeded hidden `wildlifePressure` damage with no control installed; the per-species hidden pressure driving the loss is not exposed. | open (re-confirmed at current symbols) |
| VP-62-1 | Medium | `install_wildlife_control` advertises `advisory_only` as the research override but boolean snake_case is not mirrored by `normalizeToolArgKeys`, so the provider-schema spelling is a no-op; `enforce_payback` is ignored and not echoed. | new |
| VP-62-2 | Medium | `get_wildlife_status` computes control recommendations from hidden `wildlifePressure` whenever the field has a wildlife seam and no fresh sighting, contradicting its own stale-null contract and leaking hidden seeded truth. | new |
| VP-62-3 | Medium | The enforced payback gate and published net-benefit numbers use a flat provisional `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (100,000¢) rather than the crop's value, so the gate is independent of what the field produces. | new |
| VP-62-4 | Low | `scout_wildlife` charges the standard scouting fee but no owner hours and ignores the advertised `noise_multiplier` (hard-coded 1). | new |
| VP-62-5 | Low | `install_wildlife_control` returns `controlId` as the record id (`WC-###`), overriding the requested profile id; the status tool uses the opposite vocabulary. | new |
| VP-62-6 | Low | Wildlife record ids use `uniquePrefixedId` over live, prunable records (no high-water mark), so ids can be reissued; `assertCropAnimalCareState` does not check uniqueness. | new |
| VP-62-7 | Low | `MAX_WILDLIFE_CONTROLS_PER_FIELD` (4) is unreachable as a guard: only four profiles exist and duplicate types are refused before the cap check. | new |

## Report contents

- [01-orientation.md](01-orientation.md) — status, observation and discovery reads
- [02-scouting.md](02-scouting.md) — `scout_wildlife`
- [03-controls.md](03-controls.md) — catalogue, targets, cost, efficacy, thresholds
- [04-installation.md](04-installation.md) — `install_wildlife_control`
- [05-efficacy.md](05-efficacy.md) — decay, suppression, damage through quality and harvest
- [06-alerts-and-standing.md](06-alerts-and-standing.md) — alerts, complaints, standing
- [07-profit.md](07-profit.md) — protected vs unprotected economics (source arithmetic only)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — anchor resolution and method notes

## Method

- All claims below are `source-verified` unless explicitly labelled otherwise.
- Static checks run: symbol presence/export/occurrence across `src/farmbench`, provider schema inspection through `providerVisibleTools`/`exportToolSchemas`, `normalizeToolArgKeys` alias behaviour, caller search for every wildlife helper, and registry availability/phase inspection.
- No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run.
- Source-derived arithmetic is labelled as such and proves only arithmetic bounds, never dispatcher success.
