# Wear-breakdown capacity farmer — audit index

**Verdict: PARTIAL.** Wear, breakdown and grounding are live and capacity rebinds to the
serviceable fleet — the headline phantom-slot finding is **now fixed** (grounding all 11
seed-1 machines yields `machines:0, trucks:0`). Remaining gaps are agent-visibility and
finance framing: `MACHINE_GROUNDED` has no enabling tool, standard-season lay-up is
explicit-only, and breakdown posts no immediate ledger cost.

Scope: fleet wear, grounding, lay-up and repair delay as they rebind dispatch capacity and
charge finance. Auctions, marketing and labor are out of scope except where grounding
changes them.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` probe run for this audit; **committed-artifact** = committed design doc stating intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Works (one notice gap) |
| 2 Acquisition | `02-acquisition.md` | Works |
| 3 Wear | `03-wear.md` | Works |
| 4 Breakdown and grounding | `04-breakdown-and-grounding.md` | Works (notice/finance gaps) |
| 5 Lay-up | `05-lay-up.md` | Partial |
| 6 Repair and delay | `06-repair-and-delay.md` | Works |
| 7 Finance | `07-finance.md` | Partial |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Works |

Ranked findings and exact fixes: `findings-and-fixes.md`.
