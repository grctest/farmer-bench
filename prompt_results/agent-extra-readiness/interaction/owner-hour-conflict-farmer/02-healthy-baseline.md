# Stage 2 — Healthy baseline

Under a fit owner, off-farm work must post real cash rather than a displayed figure.

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income` says wages and custom work are priced, bounded and settled.

## Source-verified chain

- `tools/registry/finance.ts#record_ancillary_income:1946-1958` computes `offFarmHours` and `wageCentsPerHour` from the call, sets `ownerAvailable = ownerAvailableFromState(state)` (`:1954`) and detects wage-only calls (`offerId === null && offFarmHours > 0 && wageCentsPerHour > 0`, `:1957-1958`). A fit owner passes the early block at `:1959-1968`.
- Wage is computed by `engine/ancillary-income.ts#offFarmWageCents:98-107` (`Math.round(offFarmHours × wageCentsPerHour)` when available) at `finance.ts:2107-2111`, gross by `ancillaryIncomeCents:55-69` (`:2112-2117`), then capped by the phase/season logic (`:2136-2147`).
- Settlement posts a balanced ledger entry at `finance.ts:2229-2306`: `cash` debit for positive net, `custom_work` credit for `recordedCents`, plus cost/liability legs; `postLedgerEntry` validates balance (`ledger.ts:141-200`). The handler then syncs `finance.cashCents` from the cash account (`:2307+`).

## Verdict

**Functional in source.** Healthy wage-only calls settle real cash through the canonical ledger; no runtime delta claimed.
