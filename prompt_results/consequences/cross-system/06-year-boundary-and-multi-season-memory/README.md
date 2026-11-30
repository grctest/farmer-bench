# Consequence audit — year boundary and multi-season memory

Source-only consequence audit. No runtime probe was authorized; no tests, lint, typecheck, `lat check`, full checks or providers were run.

Overall verdict: **Partially functional**

Technical-support result: Technical support: tick/phase/ snapshot ordering, soil seedbank/carryover/compaction carryover, perennial age/care history, rotation memory, debt/receivable/standing persistence and advisory-vs-persisted separation are source-verified; herd-replacement episode migration has no verified writer.

Economic result: Economic result: next-year yield/grade, payable/overdraft, standing-driven terms and NAV read carried truth once with no double-post; one disease-carryover path may under-refuse after replacement, leaving a bounded liability gap.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon `365 days` (plus `730 days` for storage, carryover and standing claims); probe `not re-probed`.

Evidence classes used: **source-verified** (symbol plus caller read in current source), **committed-artifact** (prior result file referenced as history only), **historical** (prior finding text, never current proof). No **runtime-probed** claims are made.

| Gate | Result | Evidence |
|---|---|---|
| Triggerable and reachable | Pass | source-verified |
| Immediate and stateful | Pass | source-verified |
| Progressive and bounded | Pass | source-verified |
| Propagating | Partial | source-verified |
| Persistent | Pass | source-verified |
| Observable and actionable | Pass | source-verified |
| Recoverable at real cost | Pass | source-verified |
| Valued and refused correctly | Partial | source-verified |
| Settled and durable | Pass | source-verified |
| Repeatable and economical | Pass | source-verified |

Coverage caveats: source-only; dynamic lot, herd, machine and ticket ids come from persisted state and were not executed; advisory projections never count as persisted mutations; helper-only seams are reported as gaps.

Links: [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]], [[src/farmbench/engine/perennial-blocks.ts#recordBlockYield]], [[src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation]]

Anchor index: see gate files for the full trace tuple per gate; matrix rows above map each scenario to its persisted stamp, Night writer, observation, buyer gate and ledger posting.
