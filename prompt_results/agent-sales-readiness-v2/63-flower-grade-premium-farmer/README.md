# 63 - The flower-grade-premium farmer

Audit of the florist grade premium lens: florist_a/b/c/cull haircuts from the lot, standing interaction, no caller regrading.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention and "no runtime ledger delta measured" where a probe would appear.

## Verdict

Works: the florist ladder lives in the one canonical grade table, `market-sale-paths` forwards the same binding instead of a copy, `gradeMultiplier` defaults an unknown grade to a haircut (never a premium), `settledLotPriceCents` reads the persisted lot grade and caps booked value by the graded quote, the direct channel scales the premium by clamped standing, caller `grade`/price aliases are ignored, and the honey A/B/C/processing ladder is a working nearest analog. Low issues: the shared generic `cull` key erases flower provenance, and an exported `flowerLotGrade` helper has no caller.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Grade truth from lot | [stage-2-grade-truth-from-lot.md](stage-2-grade-truth-from-lot.md) | works |
| 3 Published haircut table | [stage-3-published-haircut-table.md](stage-3-published-haircut-table.md) | works |
| 4 Standing interaction | [stage-4-standing-interaction.md](stage-4-standing-interaction.md) | works |
| 5 No regrading by caller | [stage-5-no-regrading-by-caller.md](stage-5-no-regrading-by-caller.md) | works |
| 6 Lot value cap | [stage-6-lot-value-cap.md](stage-6-lot-value-cap.md) | works |
| 7 Tool and catalog wiring | [stage-7-tool-and-catalog-wiring.md](stage-7-tool-and-catalog-wiring.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
