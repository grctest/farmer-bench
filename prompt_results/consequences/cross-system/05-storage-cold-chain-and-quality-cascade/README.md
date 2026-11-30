# Consequence audit — storage, cold chain and quality cascade

Source-only consequence audit. No runtime probe was authorized; no tests, lint, typecheck, `lat check`, full checks or providers were run.

Overall verdict: **Partially functional**

Technical-support result: Technical support: grain wet-clock/shrink/spoil/mycotoxin, dairy tank/SCC, produce shelf-life, forage spoilage, honey hold/taint, flower cooler and unit gates are source-verified with Night writers and buyer gates; fish health-grade outlet coverage is partial.

Economic result: Economic result: distressed discounts, drying/energy bills, disposal charges and NAV post once via ledger; unsafe-forage feed refusal and one fish outlet seam are thinner, so a small class of degraded output may price without a hard block.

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
| Recoverable at real cost | Partial | source-verified |
| Valued and refused correctly | Partial | source-verified |
| Settled and durable | Pass | source-verified |
| Repeatable and economical | Pass | source-verified |

Coverage caveats: source-only; dynamic lot, herd, machine and ticket ids come from persisted state and were not executed; advisory projections never count as persisted mutations; helper-only seams are reported as gaps.

Links: [[src/farmbench/engine/drying.ts#effectiveGradeForLot]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/dairy-operations.ts#milkGrade]]

Anchor index: see gate files for the full trace tuple per gate; matrix rows above map each scenario to its persisted stamp, Night writer, observation, buyer gate and ledger posting.
