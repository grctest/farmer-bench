# High-input premium flower farmer - agentic readiness audit

Audit header (applies to every document here):

- Persona: high-input premium flower farmer (transplants, protected structure, tuned climate, irrigation/fertigation, bloom pollination, premium cuts, aggressive cooling, florist contracts).
- Seed: `--seed 1` (fixed recorded seed; no dispatcher probe run).
- Ruleset: `standard` default; single realism mode for spatial features per `lat.md/spatial-realism.md`.
- Opening scenario: default opening farm, 365-day horizon, four phases/day. No live model provider.
- Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.
- Runtime behavior is **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - transplants, protected structures, greenhouse climate, irrigation/fertigation and pollination seams all exist and reach flower crops, and the cooler/grading/direct-sale chain is live; a premium *contract* flower program and a flower-specific climate/grade coupling are absent.
- Economic viability: **Not verifiable** from source alone (no 365-day fixed-seed run). No payback claim is made.

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation |
| [02-transplants.md](02-transplants.md) | Transplants |
| [03-protection-and-climate.md](03-protection-and-climate.md) | Protection and climate |
| [04-irrigation-and-fertility.md](04-irrigation-and-fertility.md) | Irrigation and fertility |
| [05-bloom-pollination.md](05-bloom-pollination.md) | Bloom pollination |
| [06-premium-cutting-and-grading.md](06-premium-cutting-and-grading.md) | Premium cutting and grading |
| [07-cooling-and-florist-contracts.md](07-cooling-and-florist-contracts.md) | Cooling and florist contracts |
| [08-profit-and-payback.md](08-profit-and-payback.md) | Profit and payback |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Method and limits |

Severity counts: High 1, Medium 2, Low 1.

## Headline

The premium flower loop is largely live: `cut_flowers`/`sunflower_flowers` are canonical, `TRANSPLANT_CROPS` carries both (`src/farmbench/engine/transplants.ts`), `CROP_POLLINATION` carries hive density and sensitivity for both (`src/farmbench/engine/bees.ts`), and the `flower_cooler` is a real NAV-bearing asset. The missing premium pieces are a florist contract programme (the flower outlets are direct channels only) and flower-specific climate/grade coupling; the "standing florist contract" premise is not implemented as a contract.
