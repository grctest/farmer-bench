# Minimum-input flower farmer audit (low-cost cut-stem min/max)

**Prompt:** `prompts/scenario-prompts/93-minimum-input-flower-farmer.md`
**Output dir:** `prompt_results/agent-readiness-v6/minimum-input-flower-farmer/`
**Overall verdict:** Partially functional
**Technical result:** The flower enterprise exists (two flower ids, bunch unit, grade ladder, repeat-cut cycle, cooler, florist/cull channels), but the deliberately lean strategy is not directly supported: there is no no-cooler holding action, harvest is queued until a cooler exists, and input withholding has no flower-calibrated grade response.
**Economic result:** Not verifiable. No fixed-seed probe was authorized; flower price/capacity/premium provenance is `estimate`/`low`, so a low-input vs high-input margin comparison cannot be established from source.

## Fixed evidence setup
| Item | Value |
|---|---|
| Seed | 42 (recorded setup; no run executed) |
| Ruleset | current |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | not re-probed (no dispatcher probe authorized) |

## Stage index
| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 | Cheap establishment | [stage-2-cheap-establishment.md](stage-2-cheap-establishment.md) | Partially functional |
| 3 | No-spray / no-fert tending | [stage-3-no-spray-tending.md](stage-3-no-spray-tending.md) | Partially functional |
| 4 | Hand cutting | [stage-4-hand-cutting.md](stage-4-hand-cutting.md) | Partially functional |
| 5 | Lean grading | [stage-5-lean-grading.md](stage-5-lean-grading.md) | Partially functional |
| 6 | Frugal holding | [stage-6-frugal-holding.md](stage-6-frugal-holding.md) | Not functional (no lean path) |
| 7 | Low-price direct sale and margin comparison | [stage-7-low-price-sale.md](stage-7-low-price-sale.md) | Partially functional |
| 8 | Profit and repeatability | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) | Not verifiable (economics) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Finding counts
Critical 0 · High 0 · Medium 3 · Low 3
