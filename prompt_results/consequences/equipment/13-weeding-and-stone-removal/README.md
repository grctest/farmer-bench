# Consequence audit — weeding and stone removal

Stone picker stone_picker, mechanical weeder mechanical_weeder and row hoe row_hoe (tractor-mounted, not in starting fleet): skipped/delayed/mistimed passes, stone load, weed seedbank, implement damage, crop injury, compaction, multi-season pressure, buyer and field-value consequences, repair, ledger and NAV.

Overall verdict: **Partially functional**.

Technical result: **Partially functional — seedbank, stone, timing, calibration, wear, spill, fouling, fire and treatment chains are source-verified with live callers.**.

Economic result: **Partially functional — treatment, repair, grading and resale economics settle once-only; resistance economics and weaker-outlet parity remain helper-only.**.

Run identity: seeds 1/2/3, ruleset standard, observability full, livestock detail herd, perturbation baseline, difficulty standard, stance pragmatist, horizon 365 days (730 days for year-boundary claims). Runtime NOT re-probed; no tests, lint, typecheck, lat check, full checks or live providers run.

Evidence classes used: **source-verified** (symbol read + caller traced), **committed-artifact** (symbol read, live Night/tool caller confirmed in source), **historical** (prior audit text, not proof). No **runtime-probed** claims in this audit.

| Gate | Result | Key evidence |
|---|---|---|
| Gate 01 | Pass | stone_picker |
| Gate 02 | Pass | initialStoneLoadForTexture |
| Gate 03 | Pass | stoneBruiseDockagePct |
| Gate 04 | Partially functional | weedPassTimingOutcome |
| Gate 05 | Pass for implemented state; resistance persistence is helper-only (F-13-11). | advanceWeedSeedbank |
| Gate 06 | Pass | weedManagementAlerts |
| Gate 07 | Pass | calibrateToolEntry |
| Gate 08 | Partially functional | auctionSettlement |
| Gate 09 | Pass | postLedgerEntry |
| Gate 10 | Pass (source-only) | createMachinerySystem |

## Documents
- Gates: `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md` in `prompt_results/consequences/equipment/13-weeding-and-stone-removal/`.
- `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md` in the same folder.
