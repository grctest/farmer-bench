# Deadstock-versus-cull farmer — readiness audit

Audit lens: deadstock has only disposal deadlines; saleable culls are the only real sale path.

- Prompt: `prompts/sales-prompts/47-deadstock-versus-cull-farmer.md`
- Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.
- Docs read include `lat.md/environmental-systems.md#Waste handling`, `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/tool-plumbing.md`.

## Overall verdict

**Partially functional.**

- **Technical support:** deadstock is a real, enforced non-revenue path: a carcass deadline derived from condition severity drives Night waste-inspection charges, a predation-gate overdue notice, and geometric disposal-compounding cost; selling deadstock is refused explicitly with `DEADSTOCK_NOT_SALEABLE` and posts no cash. The cull sale is real (see prompt 45).
- **Economic result:** the two paths are correctly separated in money terms, but the agent-facing guidance is inconsistent: the observation points disposal at `manage_livestock` while the only disposal action lives on `manage_predation`, and the deadline severity is computed two different ways.

## Findings at a glance

Critical 0 · High 0 · Medium 2 -> 3 · Low 2. See [findings-and-fixes.md](findings-and-fixes.md).

## Enhancement pass

Verdict unchanged: **Partially functional**. Counts: confirmed 4, corrected 0, invalidated 0, new 1 (NEW-01: the disposal observation says `disposed` after one task even when older carcasses remain, while the Night charge still runs). All four original findings re-derived; F47-4 remains source-reasoned, not runtime-probed.

## Documents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-deadstock-clock.md](stage-2-deadstock-clock.md)
- [stage-3-compliance-gate.md](stage-3-compliance-gate.md)
- [stage-4-disposal-path.md](stage-4-disposal-path.md)
- [stage-5-cull-path.md](stage-5-cull-path.md)
- [stage-6-sale-call.md](stage-6-sale-call.md)
- [stage-7-negative-test.md](stage-7-negative-test.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
