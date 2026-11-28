# Stage 4 — Night posting

**Works (source-verified).** `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:48-152`) is called by the finance composer at `src/farmbench/engine/finance-system.ts:50,129`. It posts only on `clock.day === 365`, only once per year (`lastPatronageYearIndex`), and only on unpaid delivered bushels:

- Eligible volume = `max(0, deliveredBushels - patronizedBushels)` (`:61-64`).
- `totalPatronage = coopPatronageCents(eligibleBushels)` (`:65`).
- Split via `patronageSplitCents(..., PATRONAGE_CASH_PCT)` (`:67`).
- Cash leg: debit `cash` / credit `coop_patronage` (`:98-112`). Equity leg: debit `coop_equity` / credit `coop_patronage` (`:113-132`).
- State update increments `equityCents`, `cashPatronageCents`, `patronizedBushels`, `lastPatronageYearIndex` (`:68-80`).

Taxability is real: `taxableIncomeIncludingPatronageCents` (`transfers-night.ts:29-45`) includes `coop_patronage` in the income-account fold, and the day-365 Night order runs `patronageNight` before `taxAuditNight` (`finance-system.ts:129-132`), so cash is measured in the same year it is received (`lat.md/finance.md`).

**Broken / missing.** Nothing cosmetic in the posting itself: both legs are balanced ledger posts and mutate state. A zero-eligibility year still marks `patronizedBushels = deliveredBushels` and sets the year index (`:136-148`), so a later delivery cannot be retro-paid.

**Fix.** None required for the posting seam; the earlier "never posts" suspicion is **resolved**.

Grounding: `lat.md/finance-night.md#Transfers and compliance`, `lat.md/finance.md`, `lat.md/community-welfare.md#Cooperatives`.
