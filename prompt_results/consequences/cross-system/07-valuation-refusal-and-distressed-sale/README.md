# Consequence audit — valuation, refusal and distressed sale

Source-only consequence audit. No runtime probe was authorized; no tests, lint, typecheck, `lat check`, full checks or providers were run.

Overall verdict: **Partially functional**

Technical-support result: Technical support: elevator/matrix, grade-table, standing, livestock, processing-slot, custom-work, machine/lien, food-safety and settlement seams are source-verified with persisted ids and once-only markers; distressed-timing disclosure is thinner.

Economic result: Economic result: downgrades, discounts, reputation terms, fees and haircuts price distress once with no premium relabel or double-post; forced-window timing relies on convention rather than an asserted deadline.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon `365 days` (plus `730 days` for storage, carryover and standing claims); probe `not re-probed`.

Evidence classes used: **source-verified** (symbol plus caller read in current source), **committed-artifact** (prior result file referenced as history only), **historical** (prior finding text, never current proof). No **runtime-probed** claims are made.

| Gate | Result | Evidence |
|---|---|---|
| Triggerable and reachable | Pass | source-verified |
| Immediate and stateful | Pass | source-verified |
| Progressive and bounded | Pass | source-verified |
| Propagating | Pass | source-verified |
| Persistent | Pass | source-verified |
| Observable and actionable | Partial | source-verified |
| Recoverable at real cost | Pass | source-verified |
| Valued and refused correctly | Pass | source-verified |
| Settled and durable | Pass | source-verified |
| Repeatable and economical | Pass | source-verified |

Coverage caveats: source-only; dynamic lot, herd, machine and ticket ids come from persisted state and were not executed; advisory projections never count as persisted mutations; helper-only seams are reported as gaps.

Links: [[src/farmbench/engine/elevator.ts#buildSettlementTicket]], [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]], [[src/farmbench/engine/buyer-standing.ts#buyerStandingBlock]]

Anchor index: see gate files for the full trace tuple per gate; matrix rows above map each scenario to its persisted stamp, Night writer, observation, buyer gate and ledger posting.
