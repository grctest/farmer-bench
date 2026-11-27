# Stage 4: Night posting

Does `patronageNight` post a real distribution on the finance night path?

## Design intent

lat.md/finance-night#Transfers and compliance: patronage tenth in the Night order, one distribution per crop year.

## Source-verified evidence

- `patronageNight` (`transfers-night.ts:48-152`) is called by `src/farmbench/engine/finance-system.ts:50,129` between tax passes (`:126`, `:131`).
- On day 365, when `lastPatronageYearIndex !== yearIndex`, it increments state equity/cashPatronage and posts balanced ledger legs: `cash` debit / `coop_patronage` credit and `coop_equity` debit / `coop_patronage` credit (`:94-135`).
- `deliver_to_coop` (`community.ts:593-669`) pays the same split at delivery and marks `patronizedBushels`, so the Night pass cannot pay twice.
- Cash is taxable when received: `taxableIncomeIncludingPatronageCents` (`transfers-night.ts:29-45`, includes `coop_patronage` at `:36`) is called by `src/farmbench/engine/tax.ts:101,524`, `tax-audit-night.ts:53` and `observe-views.ts:1087`.

## Verdict

WORKS — cash and equity land in ledger and state; equity is haircut-valued in NAV; taxability is shared.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
