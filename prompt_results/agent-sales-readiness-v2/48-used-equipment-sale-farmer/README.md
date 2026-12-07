# Used-equipment-sale farmer — readiness audit

Audit lens: resale value scaled by condition with gain/loss posting and work-order binding.

- Prompt: `prompts/sales-prompts/48-used-equipment-sale-farmer.md`
- Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.
- Docs read include `lat.md/machinery-labor.md`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md`.

## Overall verdict

**Fully functional.**

- **Technical support:** `sell_machine` is registered and dispatched. It prices the machine with the same condition-scaled, hours/age-depreciated basis NAV uses (`machineSaleQuoteCents` → `realisticResaleValueCents`), nets the auction commission and transport, blocks a work-order-bound machine with `MACHINE_IN_USE`, posts a balanced cash/equipment/gain-or-loss entry, and removes the asset.
- **Economic result:** the condition helper is not decorative: condition, hours and age move the quote that reaches cash, and the removed machine leaves the NAV machinery bucket while cash enters it. Only low-severity polish issues remain.

## Findings at a glance

Critical 0 · High 0 · Medium 0 · Low 5. See [findings-and-fixes.md](findings-and-fixes.md).

## Documents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-condition-scaling.md](stage-2-condition-scaling.md)
- [stage-3-book-value.md](stage-3-book-value.md)
- [stage-4-work-order-binding.md](stage-4-work-order-binding.md)
- [stage-5-sale-call.md](stage-5-sale-call.md)
- [stage-6-gain-loss-posting.md](stage-6-gain-loss-posting.md)
- [stage-7-nav-reflection.md](stage-7-nav-reflection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
