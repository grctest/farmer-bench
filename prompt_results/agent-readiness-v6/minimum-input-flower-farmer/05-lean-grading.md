# Stage 5 — Lean grading

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `process_harvest_lot` + `build_postharvest_line` (optional for this persona) | `flower_grading` line 350,000¢ capital (`postharvest.ts:82-92`) | `processHarvestLot` mints `<lot>-GRADED` with persisted grade (`552-570`) | Graded lot id returned | Labour/energy cash; premium inventory/other_income (`585-608`) | source-verified | Pass (optional path exists) |
| Effective (no-line) | **Raw lot sells without grading**: `sell_direct` grade gate uses persisted grade on raw lots; graded-lot gate applies only when `isGradedLotId` (`market-channels.ts:762-781`) | No line prerequisite in sale handler | Raw `FL-` lot quantity>0, bunch unit, grade florist_a/b/c ⇒ eligible (subject to cooler gate stage 06/07) | Grade on lot persisted at harvest | — | source-verified | Pass |
| Effective (downgrade) | Skipped inputs downgrade via quality (stage 03), **not** via grading bench | — | Grading cannot upgrade: grade = lot.grade (`postharvest.ts:558-560`) | — | Premium +15% is book value, capped at settlement by quote | source-verified | Pass |
| Settled | Graded shelf-life 7d spoilage once (`postharvest.ts:651-717`) | — | Raw lots: vase-life downgrade instead (stage 06) | — | Write-down losses/inventory | source-verified | Pass |
| Reachable | Bench capacity 300 kg/day partial-processes (`474-501`) leaving raw remainder sellable | — | Partial intake keeps raw lot alive (`571-584`) | — | — | source-verified | Pass |

## Trace

The lean claim "skip the line, sell the raw bunch lot" is **true in current source** — grading is an optional premium/book-value step, not a sale prerequisite. This is the one stage where the prompt's older premise (no-line blocks sale) is now false. The blocker sits one stage later (holding/sale cooler gate), not at grading.

Findings: none blocking in this stage.
