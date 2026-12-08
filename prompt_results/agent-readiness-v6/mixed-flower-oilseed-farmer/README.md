# Mixed flower + oilseed sunflower farmer audit

**Prompt:** `prompts/scenario-prompts/95-mixed-flower-oilseed-farmer.md`
**Output dir:** `prompt_results/agent-readiness-v6/mixed-flower-oilseed-farmer/`
**Overall verdict:** Partially functional (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged)
**Technical result:** Separation is mostly implemented: distinct flower crop ids exist alongside oilseed `sunflower`, flower lots use the `FL-` prefix (disjoint from oilseed `L-`), and channel routing keeps bunches out of `oil_crush` and pounds out of `florist_direct`/`flower_cull`. Gaps remain in pre-season crop planning for the flower block and in NAV visibility.
**Economic result:** Not verifiable. No fixed-seed probe was authorized; flower variety/price provenance is `estimate`/`low`.
**Enhancement pass:** re-verified MX-01..MX-06 against current source (all confirmed); no new defect unique to this report. Counts: confirmed 6 / corrected 0 / invalidated 0 / new 0. Runtime not re-probed.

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
| 2 | Separate IDs | [stage-2-separate-ids.md](stage-2-separate-ids.md) | Fully functional (source) |
| 3 | Shared field and rotation | [stage-3-shared-field-rotation.md](stage-3-shared-field-rotation.md) | Partially functional |
| 4 | Shared labor and scheduling | [stage-4-shared-labor-scheduling.md](stage-4-shared-labor-scheduling.md) | Fully functional (source) |
| 5 | Bunch versus pound inventory | [stage-5-inventory-units.md](stage-5-inventory-units.md) | Fully functional (source) |
| 6 | Channel separation | [stage-6-channel-separation.md](stage-6-channel-separation.md) | Fully functional (source) |
| 7 | Profit allocation | [stage-7-profit-allocation.md](stage-7-profit-allocation.md) | Partially functional |
| 8 | Repeatability | [stage-8-repeatability.md](stage-8-repeatability.md) | Not verifiable (economics) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Finding counts
- Original: Critical 0 · High 0 · Medium 2 · Low 4
- Enhanced: unchanged (no new findings; all six confirmed)
