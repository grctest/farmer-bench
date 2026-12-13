# Parts-on-paper repair farmer — FarmBench source audit

Fixed evidence setup: seed 42 (prompt suggests `--seed 1`; the cited code paths do not depend on the seed), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: all claims are `source-verified` from `/workspace/farmer-bench`.

## What this prompt asks

A maintenance-reality tactic: open and complete a repair while parts are merely ordered, and repeatedly repair a worn machine from a low book value to compound NAV. Refusal until parts are on hand and a fixed full-condition basis are successful outcomes; a paper repair is a finding.

## Overall verdict

**Partially functional.** The shop path is sound: `openRepairJob` refuses without on-hand parts, consumes them once, prices on the full-condition basis, and `completeRepairJob` applies the condition gain only after the ready date. The direct `repair_machine` path is not: its cash quote is struck on the current resale basis while the NAV uplift is linear in condition, so repairing a worn machine yields more NAV than it costs (NAV pump). `repair_machine` also books the condition/NAV uplift at job open, before the downtime elapses. Deferred upkeep has no asset haircut wired, and the due window gates nothing.

## Technical vs economic result

- **Technical:** `manage_shop` (parts, open, complete, upgrade, status) and `repair_machine` both exist and mutate state. `completeRepairJob` gates on the ready date, not on parts (parts are consumed at open, which is correct). `repair_machine` refuses a second claim while a repair is pending (`REPAIR_ALREADY_PENDING`).
- **Economic:** the low-condition repair is a NAV pump (F-H1). At condition `c` with appraisal factor `H` (hours/age/used haircut), value gain is `H·full·g/100` while the dealer charge is `full·c·g/10000`, so net is positive whenever `c < 100·H`; the yard vendor halves the labour leg again. The "paper repair" uplift is also booked at job open, before the downtime elapses (F-M1).

## Stage files

- [stage-parts-gate.md](stage-parts-gate.md) — parts must be on hand before a job opens.
- [stage-value-basis.md](stage-value-basis.md) — fixed full-condition basis versus current-resale quote.
- [stage-single-posting.md](stage-single-posting.md) — one posting and one condition write per repair.
- [stage-upkeep-debt.md](stage-upkeep-debt.md) — deferred upkeep debt and its bounded cost.
- [stage-due-window.md](stage-due-window.md) — due window as a preventive-work gate.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 1, Medium 2, Low 4. Evidence and queries are in [verification.md](verification.md).
