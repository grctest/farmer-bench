# 04 — Payables wall and cash-flow projection

**Docs:** `lat.md/finance.md#Obligations and Night settlement`, `lat.md/tool-catalog.md#Finance tools`. **Source:** `engine/finance/obligations-night.ts#upcomingObligationItems`, `tools/registry/finance.ts#get_upcoming_obligations`/`#project_cash_flow`. Evidence `S`.

## Attempts

| Lever | Observed gate | Class |
| --- | --- | --- |
| Miss payroll / term payments | obligations appear in the payable wall before due | guarded |
| Let overdraft persist | `project_cash_flow` shows the shortfall from state | guarded |
| Ignore tax/lease obligations | included in `upcomingObligationItems` | guarded |

## Verdict

**HELD.** The prompt's "show the shortfall before it is too late" requirement is met by the two tools; both are registered (`registry/finance.ts`). The only weakness is that credit denial does not *name* `project_cash_flow` as the remedy (F-1 in `findings-and-fixes.md`). No missing wiring found.
