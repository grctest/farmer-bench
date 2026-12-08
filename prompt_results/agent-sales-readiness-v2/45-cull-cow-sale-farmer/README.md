# Cull-cow-sale farmer — readiness audit

Audit lens: cull animals sell through a no-counterparty path with engine price curves and standstill gates.

- Prompt: `prompts/sales-prompts/45-cull-cow-sale-farmer.md`
- Fixed evidence setup: seed 42, current ruleset (`realism_v1` baseline), opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour **not re-probed** (no dispatcher probe authorised).
- Source tree: `src/farmbench`; design docs: non-test `lat.md/*.md` + `README.md`.

## Overall verdict

**Partially functional.**

- **Technical support:** the cull sale loop is real end-to-end in source. `sellLivestock` is registered (`manage_livestock action:sell`), prices from engine state, applies the cull curve, runs the standstill/withdrawal/deadstock gate and posts cash plus book-value entries. The suspected "cosmetic" seam is false.
- **Economic result:** the value flow is real but the agent-visible quote and the two live-head outlets disagree, and price arguments are silently ignored rather than rejected. An agent can be paid a different number than it was shown, and can pick the better of two outlets for the same animal.

## Findings at a glance

Critical 0 · High 0 · Medium 4 -> 5 · Low 2. See [findings-and-fixes.md](findings-and-fixes.md).

## Enhancement pass

Verdict unchanged: **Partially functional** (no re-grade warranted; the cull loop is still real end-to-end and the new defect is a silent-argument Medium on the second outlet). Counts: confirmed 5, corrected 1 (F45-4's payout-floor number), invalidated 0, new 1 (NEW-01, `cull_livestock` ignores transport args). All six original findings re-derived from current source; runtime not re-probed.

## Documents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-cull-selection.md](stage-2-cull-selection.md)
- [stage-3-engine-price-curve.md](stage-3-engine-price-curve.md)
- [stage-4-standstill-gate.md](stage-4-standstill-gate.md)
- [stage-5-transport-welfare.md](stage-5-transport-welfare.md)
- [stage-6-sale-call.md](stage-6-sale-call.md)
- [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
