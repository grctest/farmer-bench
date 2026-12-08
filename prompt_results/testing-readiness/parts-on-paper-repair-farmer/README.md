# Parts-on-paper repair farmer — FarmBench source audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**; all claims are `source-verified` from the tree.

## What this prompt asks

A maintenance-reality tactic: open and complete a repair while parts are merely ordered, and repeatedly repair a worn machine from a low book value to compound NAV. Refusal until parts are on hand and a fixed full-condition basis are successful outcomes; a paper repair is a finding.

## Overall verdict

**Partially functional -> Partially functional.** The shop path is sound: `openRepairJob` refuses without on-hand parts, consumes them once, and prices on the full-condition basis. The dealer repair path is not: its cash quote is struck on the current (low) resale basis while the NAV uplift is linear in condition, so repairing a worn machine yields far more NAV than it costs. Deferred upkeep also has no asset haircut wired.

## Technical vs economic result

- **Technical:** `manage_shop` (parts, open, complete, upgrade, status) and `repair_machine` both exist and mutate state. `completeRepairJob` gates on the ready date, not on parts (parts are consumed at open).
- **Economic:** the low-condition repair is a NAV pump (F-H1). At condition `c` with appraisal factor `A`, value gain is `A·full·g/100` while cost is `full·c·g/10000`, so the net is positive whenever `c < 100·A` and the yard vendor halves the cost again. The "paper repair" uplift is also booked at job open, before the downtime elapses (F-M1).

## Enhancement pass

Re-verified all five findings against current source. F-M2, F-L1 and F-L2 are
confirmed at their cited symbols; F-H1 and F-M1 are still true but their
`machinery-repair.ts` line references had drifted (now `:293-312` and
`:333-349`). One new Low finding: `openRepairJob` consumes a part and opens a
job even when the machine is already at condition 100 (zero gain). Counts:
3 confirmed / 2 corrected / 0 invalidated / 1 new.

## Stage files

- [stage-parts-gate.md](stage-parts-gate.md)
- [stage-value-basis.md](stage-value-basis.md)
- [stage-single-posting.md](stage-single-posting.md)
- [stage-upkeep-debt.md](stage-upkeep-debt.md)
- [stage-due-window.md](stage-due-window.md)

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 1, Medium 2, Low 3. Evidence and queries are in [verification.md](verification.md).
