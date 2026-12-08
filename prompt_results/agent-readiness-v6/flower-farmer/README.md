# Cut-flower farmer audit (annual repeat-cut bunch enterprise)

**Prompt:** `prompts/scenario-prompts/92-flower-farmer.md`
**Output dir:** `prompt_results/agent-readiness-v6/flower-farmer/`
**Overall verdict:** Partially functional
**Technical result:** The flower enterprise is implemented end-to-end in current source: two canonical flower crop ids, a bunch sale unit, a florist grade ladder, a repeat-cut lifecycle, a flower cooler asset, a florist direct channel and a cull outlet, state-derived quality, and a florist specialty programme. Remaining gaps are NAV visibility, a silent labour-charge fallback, and a cooler prerequisite on every cut.
**Economic result:** Not verifiable. Catalog flower prices, capacities and premiums are `estimate`/`low` provenance, and no fixed-seed public-dispatcher run was authorized.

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
| 2 | Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Partially functional |
| 3 | Bloom and tending | [stage-3-bloom-and-tending.md](stage-3-bloom-and-tending.md) | Partially functional |
| 4 | First cut | [stage-4-first-cut.md](stage-4-first-cut.md) | Partially functional |
| 5 | Repeat cuts | [stage-5-repeat-cuts.md](stage-5-repeat-cuts.md) | Fully functional (source) |
| 6 | Bunch grading and cooling | [stage-6-bunch-grading-and-cooling.md](stage-6-bunch-grading-and-cooling.md) | Partially functional |
| 7 | Florist sale | [stage-7-florist-sale.md](stage-7-florist-sale.md) | Partially functional |
| 8 | Profit and repeatability | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) | Not verifiable (economics) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Finding counts
Critical 0 · High 0 · Medium 3 · Low 4

## Enhancement pass

Verdict history: original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Re-verification: 6 findings confirmed, 1 corrected (FF-03's cooler gate is whole-field only), 0 invalidated, and 1 new Medium finding (NEW-01: zoned flower harvest bypasses the cooler gate and the flower cut-labour posting). Counts with the new finding: Critical 0 · High 0 · Medium 4 · Low 4. All evidence is source-verified; runtime was not re-probed.
