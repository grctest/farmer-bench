# Mixed flower + oilseed sunflower farmer - agentic readiness audit

Audit header (applies to every document here):

- Persona: mixed enterprise - cut flowers plus oilseed sunflower, separate ids/units/channels, shared field rotation and labor pool.
- Seed: `--seed 1` (fixed recorded seed; no dispatcher probe run).
- Ruleset: `standard` default (single realism mode for spatial features).
- Opening scenario: default opening farm, 365-day horizon, four phases/day. No live model provider.
- Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.
- Runtime behavior is **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - crop ids, varieties, rotation memory, units and channels are genuinely separate; NAV has no separate flower line and zoned flower lots reuse the grain `L-` prefix.
- Economic viability: **Not verifiable** from source alone. No profit claim.

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation |
| [02-separate-ids.md](02-separate-ids.md) | Separate IDs |
| [03-shared-field-and-rotation.md](03-shared-field-and-rotation.md) | Shared field and rotation |
| [04-shared-labor-and-scheduling.md](04-shared-labor-and-scheduling.md) | Shared labor and scheduling |
| [05-bunch-vs-pound-inventory.md](05-bunch-vs-pound-inventory.md) | Bunch versus pound inventory |
| [06-channel-separation.md](06-channel-separation.md) | Channel separation |
| [07-profit-allocation.md](07-profit-allocation.md) | Profit allocation |
| [08-repeatability.md](08-repeatability.md) | Repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Method and limits |

Severity counts: Medium 2, Low 2.

## Headline

The two enterprises are distinct: `cut_flowers`/`sunflower_flowers` are flower ids with `bunch` units and florist channels, while `sunflower` is a pound-denominated oilseed with `oil_crush`. Named flower variety rows exist (`src/farmbench/catalog/data/varieties/varieties.json`, served by `varietiesForCrop`), and both flower crops and oilseed sunflower share the sclerotinia rotation host group. The remaining separation gaps are the NAV line and the zoned lot prefix.
