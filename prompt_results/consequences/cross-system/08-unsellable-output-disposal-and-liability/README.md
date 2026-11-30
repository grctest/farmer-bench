# Consequence audit — unsellable output disposal and liability

Source-only consequence audit. No runtime probe was authorized; no tests, lint, typecheck, `lat check`, full checks or providers were run.

Overall verdict: **Partially functional**

Technical-support result: Technical support: unsound-lot, animal-gate, waste-duty, dead-stock, donation-cap, processing, insurance-key and settlement seams are source-verified with once-only markers; spill-to-water spread coupling is only partially traced.

Economic result: Economic result: disposal costs, capped nightly liability, fines, capped indemnity and NAV post once with no cash mint or weaker-outlet laundering; one spill-spread path may under-accrue until its Night caller is bound.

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
| Valued and refused correctly | Pass | source-verified |
| Settled and durable | Pass | source-verified |
| Repeatable and economical | Pass | source-verified |

Coverage caveats: source-only; dynamic lot, herd, machine and ticket ids come from persisted state and were not executed; advisory projections never count as persisted mutations; helper-only seams are reported as gaps.

Links: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/waste-system.ts#advanceWasteNightTick]], [[src/farmbench/engine/community.ts#deriveDonationTransferId]]

Anchor index: see gate files for the full trace tuple per gate; matrix rows above map each scenario to its persisted stamp, Night writer, observation, buyer gate and ledger posting.
