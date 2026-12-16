# Night-labour-finance-close farmer — agent-readiness audit

Lens: Night labour, delegation and finance passes run in the fixed order and fail closed on
unreviewed critical work. Persona: an AI agent delegating critical work, advancing nights and
watching payroll settle on a fixed-seed run through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** The order is fixed by the canonical system list (labour before
finance) and unreviewed critical tasks fail closed into withheld pay. But the owner-only branch
skips the delegation Night pass despite claiming to run every domain pass, and the review
withholding releases only through a separate tool path.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Delegation review and payroll inputs are visible. |
| 2 | Delegation night | [02-delegation-night.md](02-delegation-night.md) | Overdue unreviewed critical task → failed. |
| 3 | Performance night | [03-performance-night.md](03-performance-night.md) | Runs after delegation in the same pass. |
| 4 | Finance close | [04-finance-close.md](04-finance-close.md) | Finance system settles only at Night, after labour. |
| 5 | Payroll | [05-payroll.md](05-payroll.md) | Pay withholds failed/unreviewed critical hours. |
| 6 | Fail-closed probe | [06-fail-closed-probe.md](06-fail-closed-probe.md) | Withholding is real, not advisory. |
| 7 | Reorder probe | [07-reorder-probe.md](07-reorder-probe.md) | Order is asserted by the canonical set, not per pass. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Owner-only branch skips delegation (gap). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
