# Gate 4 — Propagating

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Spread path | Mechanism | Evidence |
|---|---|---|
| Bee/hive | `cut_flowers` pollination sensitivity `light` | `bees.ts:645` |
| Rotation pathogen | Host group `sclerotinia` shared with sunflower/dry bean/sunflower_flowers | `crop-quality.ts:1629`, `:1612` |
| Cooler capacity | Shared `flower_cooler`; a later lot may hit `COOLER_FULL_CODE` | `infrastructure-assets.ts`, `crop-completion.ts:1445` |
| Cutting crew | Labour hours per acre | `labor.ts:20` (`cut_flowers: 12`) |
| Florist headroom | Demand cap shared per crop/year | `flower-enterprise.ts:236` |
| Other held lots | Night decay over all held lots | `flower-quality.ts#advanceFlowerQuality` |

Pathogen pressure reaches the successor through the live host-group table.
**Verdict: pass (source-verified).**
