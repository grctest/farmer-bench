# Stage 5 — Payoff and release

**Stage verdict: fully functional.**

A posted payoff artifact authorises one release. `pay_off_lien` pays the operating-line principal and records `lender_payoff:<id>`; `release_lien` requires both pledge and payoff and is idempotent. A sale without payoff posts nothing.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `pay_off_lien` `finance-credit.ts:955`; `release_lien` `finance-credit.ts:863`; alias `record_lien_release` `finance-credit.ts:1351`. |
| Reachable | Requires an existing pledge; release requires payoff. No cash needed when operating principal is zero (`finance-credit.ts:995-1012`). |
| Executed | Payoff `finance-credit.ts:961-1064`; release `finance-credit.ts:869-949`. |
| Effective | Payoff debits `operating_loan` and credits `cash` for the ledger balance (`finance-credit.ts:1025-1041`); `syncDebt` reduces `finance.debtCents` (`finance-credit.ts:1042`). Release appends `lien_release:<id>` via `recordLienRelease` (`lender.ts:767-784`). |
| Observable | `INSUFFICIENT_FUNDS` carries `enablingTool:'borrow_operating_line'` (`finance-credit.ts:1014-1024`); payoff returns `enablingTool:'release_lien'` (`finance-credit.ts:1057-1062`); release returns `released:true`. |
| Settled | One balanced ledger posting for payoff; no posting for release. |
| Repeatable | Second payoff returns `OK` with `payoffCents:0, alreadyPaid:true` (`finance-credit.ts:976-985`); second release returns a copy unchanged (`lender.ts:780-782`). |

## Trace

- Public tools: `pay_off_lien`, `release_lien`.
- Handler order: not pledged → `NOT_PLEDGED` (`finance-credit.ts:973-975`, `881-887`); no payoff → `PAYOFF_REQUIRED` with `enablingTool:'pay_off_lien'` (`finance-credit.ts:889-899`); insufficient cash → `INSUFFICIENT_FUNDS`.
- Engine mutation: ledger + `finance.debtCents` for payoff; applications marker for release.
- Persisted state: `lender_payoff:<id>`, `lien_release:<id>`.
- Observation/alert: `get_lender_status` exposes `lienPayoff` and `lienRelease` per pledge (`finance.ts:1375-1381`); observation exposes `payoffReadyIds`, `releasedLienIds`, `payoffEnablingTool` (`observe.ts:2891-2910`).
- Ledger/NAV: payoff lowers cash and operating debt equally; no NAV mint.

## Assessment

The payoff-gated release is real and idempotent. No defect found at this stage.
