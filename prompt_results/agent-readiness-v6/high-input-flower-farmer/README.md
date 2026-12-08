# High-input premium flower farmer audit (protected, irrigated, contracted stems)

**Prompt:** `prompts/scenario-prompts/94-high-input-flower-farmer.md`
**Output dir:** `prompt_results/agent-readiness-v6/high-input-flower-farmer/`
**Overall verdict:** Partially functional (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged)
**Enhancement pass:** confirmed 5 · corrected 1 · invalidated 0 · new 1. HI-02 re-graded Medium -> Low (bunch settlement is already unit-correct; naming only), HI-05's owner moved to `tools/registry/storage.ts`, and NEW-01 adds a cross-field cut-labour once-key collision. Runtime not re-probed.
**Technical result:** Premium inputs exist (flower transplants, hive pollination mapping, flower specialty programme, cooler, premium/cull channels), but the premium strategy is only generically supported: protected cultivation and greenhouse climate have no flower-specific handling, the florist programme rides bushel-named specialty machinery, and there is no flower-specific pollination seam beyond the generic apiary factors.
**Economic result:** Not verifiable. No fixed-seed probe was authorized; structure capital (400,000c cooler), nightly energy and flower prices are estimate/low, so payback cannot be claimed.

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
| 2 | Transplants | [stage-2-transplants.md](stage-2-transplants.md) | Fully functional (source) |
| 3 | Protection and climate | [stage-3-protection-and-climate.md](stage-3-protection-and-climate.md) | Partially functional |
| 4 | Irrigation and fertility | [stage-4-irrigation-and-fertility.md](stage-4-irrigation-and-fertility.md) | Partially functional |
| 5 | Bloom pollination | [stage-5-bloom-pollination.md](stage-5-bloom-pollination.md) | Partially functional |
| 6 | Premium cutting and grading | [stage-6-premium-cutting-and-grading.md](stage-6-premium-cutting-and-grading.md) | Partially functional |
| 7 | Cooling and florist contracts | [stage-7-cooling-and-contracts.md](stage-7-cooling-and-contracts.md) | Partially functional |
| 8 | Profit and payback | [stage-8-profit-and-payback.md](stage-8-profit-and-payback.md) | Not verifiable (economics) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Finding counts
Critical 0 · High 0 · Medium 3 · Low 3 (original) -> Critical 0 · High 0 · Medium 3 · Low 4 (enhanced; HI-02 re-graded, NEW-01 added)
