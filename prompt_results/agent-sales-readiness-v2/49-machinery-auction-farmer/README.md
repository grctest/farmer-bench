# 49 - The machinery-auction farmer

## Entity
Agent that lists a machine, reads a hammer estimate, sets a reserve, absorbs a
reserve failure and relists, then confirms the hammer settles to cash and the
relist fee is charged.

## Overall verdict: **Partially functional**
- **Technical support: Fully functional.** The list → settle → relist loop is
  registered, reachable by phase, engine-priced and posts real cash.
- **Economic result: Partially functional.** The auction outlet realises
  materially more than the carrying value used by NAV and by the direct
  `sell_machine` outlet because the auction gross omits the used-sale haircut
  and wear deduction. The reserve is also compared to gross, not net proceeds.

## Stage index
- [stage-1-2-orientation-hammer.md](stage-1-2-orientation-hammer.md) - orientation and hammer inputs
- [stage-3-4-reserve-settlement.md](stage-3-4-reserve-settlement.md) - reserve gate and settlement
- [stage-5-6-relist-tools.md](stage-5-6-relist-tools.md) - relist cost and auction tools
- [stage-7-8-determinism-evidence.md](stage-7-8-determinism-evidence.md) - determinism and settlement evidence
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings
- [verification.md](verification.md) - evidence, limits, fixed setup

## Evidence discipline
Fixed setup: seed 42 fallback (prompt suggests `--seed 1`; both are handled
identically by the RNG), current ruleset, opening scenario "standard diversified
farm", horizon 365 days. No harness was run: all runtime behaviour is marked
**not re-probed**.

## Enhancement pass
Verdict unchanged: **Partially functional** -> **Partially functional**. Re-verified against current source: 5 confirmed (MA-1, MA-3, MA-4, MA-5, MA-6), 1 corrected (MA-2), 0 invalidated, 3 new (NEW-01 auctions observation hides non-open listings; NEW-02 stale listings and no withdraw path; NEW-03 relist fee on a ghost listing). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
