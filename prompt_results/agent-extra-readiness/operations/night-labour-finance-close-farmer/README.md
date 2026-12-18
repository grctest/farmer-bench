# Night-labour-finance-close farmer — agent-readiness audit

**Lens:** Night labour, delegation and finance passes run in a fixed order and fail closed on
unreviewed critical work. **Persona:** an AI agent delegating critical work, ending nights,
reviewing delegations and watching payroll/score settle through the public tool surface on a
fixed-seed 365-day season. No live model provider was invoked.

**Method / evidence labels**

- **source-verified** — read directly in this checkout (file + symbol + live-caller chain).
- **committed-artifact** — a committed doc/test pins the contract.
- **runtime-probed** — *none*: the operator forbade running tests/harnesses for this re-run, and
  the fixed-seed dispatcher probe was skipped. Findings rest on static file/symbol evidence only.
- **historical** — the prior report in this folder, used only as a lead.

**Verdict: READY-WITH-ONE-HIGH-GAP.** The ordered night chain and the payroll fail-closed path are
live, observable and correctly wired. The *scoring* half of fail-closed is documented and
implemented as a policy function but is never fed the telemetry by any live caller: an attempt that
leaves critical work unreviewed still ranks by NAV. Residual lower-severity gaps: the owner-only
night branch skips the delegation pass (not reachable through the public tool surface), the
internal night-pass order is unasserted, and there is no consolidated settlement/score explanation
of a blocked decision.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Pass order, review backlog and payroll inputs are all published. |
| 2 | Delegation night | [02-delegation-night.md](02-delegation-night.md) | Overdue unreviewed critical task → `failed` + `unreviewed_critical`. |
| 3 | Performance night | [03-performance-night.md](03-performance-night.md) | Runs immediately after delegation in the same Night helper. |
| 4 | Finance close | [04-finance-close.md](04-finance-close.md) | Night-only, after labour; order asserted each tick and pinned by test. |
| 5 | Payroll | [05-payroll.md](05-payroll.md) | Withholds failed critical hours; `verify_task` releases the hold. |
| 6 | Fail-closed probe | [06-fail-closed-probe.md](06-fail-closed-probe.md) | Payroll blocks for real; score/rankability does not (High). |
| 7 | Reorder probe | [07-reorder-probe.md](07-reorder-probe.md) | Top-level order is enforced; inner night order is not. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Evidence persists; no fixed-seed re-probe this run. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and
file/symbol-level fixes, including the **Resolved since prior audit** subsection.
