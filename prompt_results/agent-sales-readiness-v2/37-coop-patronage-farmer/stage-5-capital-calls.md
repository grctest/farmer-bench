# Stage 5: Capital calls

Does `settleDueCoopCapitalCalls` remove real cash on the due date?

## Design intent

lat.md/community-welfare#Cooperatives: calls are 10% of equity, issued day 30 with 14-day notice, settled on the Night lending pass.

## Source-verified evidence

- `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts:277-385`) filters due items on exact year/day and amount > 0, then posts `coop_equity` debit / `cash` credit (`:336-352`) and refreshes `finance.cashCents` from the ledger (`:356-359`).
- Live caller: `src/farmbench/engine/finance/lending-night.ts:25,115`. Engine issuance `scheduleEngineCoopCapitalCall` (coop-system.ts:112-145) is called at `lending-night.ts:23,114`; terms come from `coopCapitalCallTerms` (`:89-104`) at the published `COOP_CAPITAL_CALL_PCT`/notice days.
- Agent tools `coop_capital_call`, `schedule_coop_capital_call` and `pay_coop_call` (`finance.ts:1507,1591,1804`) mutate the same cash/equity legs; insufficient cash defers up to `COOP_CALL_DEFERRAL_CAP` (`:294-335`) then defaults (`:296-302`, `applyCoopCallDefault` at `:261-272`).

## Verdict

WORKS — cash is genuinely removed and equity increased via balanced postings.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
