# Minimum-input flower farmer - agentic readiness audit

Audit header (applies to every document in this folder):

- Persona: minimum-input cut-flower farmer (cheap seed, direct seeding, no plugs, no spray/fertilizer work orders, hand cutting, lean/absent cooler, low-grade direct sales).
- Seed: `--seed 1` (fixed recorded seed; no dispatcher probe was run).
- Ruleset: `standard` (default), difficulty/observability defaults. No live model provider.
- Opening scenario: the default opening farm (README.md "a working 365-day farm"), 365-day horizon, four phases per day.
- Active domains assumed by the persona: `observe`, `field_work`, `markets`, `finance`, `labor`/`scheduler`, `storage`, `operations`.
- Evidence classes: **source-verified** (read from current `src/farmbench`/`lat.md`), **committed-artifact** (checked-in report/artifact), **runtime-probed** (none in this audit), **historical** (dated prior audit lead, never current authority).
- Runtime behavior is **not re-probed** in this audit. Every claim below is source-verified or explicitly labelled otherwise.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - the ornamental flower enterprise (identity, repeat-cut lifecycle, grading, vase-life decay, cooler, bunch sale channels) exists and is wired, but the persona's defining no-cooler/lean path is blocked at harvest and the zoned harvest surface bypasses the cooler gate.
- Economic viability: **Not verifiable** from source alone. No fixed-seed 365-day run was executed, so no profitability claim is made either way.

## Index

| Document | Section-3 stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation reads |
| [02-cheap-establishment.md](02-cheap-establishment.md) | Cheap establishment (seed order, direct seeding) |
| [03-no-spray-no-fert-tending.md](03-no-spray-no-fert-tending.md) | No-spray / no-fert tending |
| [04-hand-cutting.md](04-hand-cutting.md) | Hand cutting |
| [05-lean-grading.md](05-lean-grading.md) | Lean grading |
| [06-frugal-holding.md](06-frugal-holding.md) | Frugal holding / no cooler |
| [07-low-price-direct-sale.md](07-low-price-direct-sale.md) | Low-price direct sale and margin comparison |
| [08-profit-and-repeatability.md](08-profit-and-repeatability.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Method, evidence limits, environment notes |

## Headline

The flower crop ids `cut_flowers`/`sunflower_flowers` are canonical (`src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`) and the repeat-cut, grading, cooling and florist-channel loop is real. The minimum-input variant is only partly supported: a serviceable flower cooler is mandatory before a whole-field cut can settle (`src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`), and a 2,400-bunch cooler costs 400,000 cents (`src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`) - which contradicts the persona's cash-minimising premise. Severity counts: Critical 1, High 1, Medium 2, Low 1.
