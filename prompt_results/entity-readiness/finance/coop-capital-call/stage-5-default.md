# Stage 5 - Default

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## `applyCoopCallDefault`

On an item with `deferrals > COOP_CALL_DEFERRAL_CAP` (`settleOverdueCoopCalls`):
- default key `coop_call_default:<clock.yearIndex>:<item.id>`; if already present, only removes the item (idempotent);
- equity penalty `capitalCallCents(coop.equityCents, 0.05)` capped by the `coop_equity` ledger balance;
- balanced posting `losses` debit / `coop_equity` credit for the penalty;
- `coop.equityCents` reduced by the posted amount;
- funds key `coop_call_default_cents:<clock.yearIndex> += item.amountCents`;
- item removed;
- `COOP_CALL_DEFAULT` notice;
- neighbour standing and `COUNTERPARTY.coopContract` reputation each docked
  `COOP_CALL_DEFAULT_STANDING_PENALTY = 10`.

## Recovery

`pay_coop_call` pays the funds debt from cash, restores `coop.equityCents`, and posts
`coop_equity` debit / `cash` credit. Standing is not restored (documented).

## Findings

- **COOP-07**: the default debt is a funds memo, not a ledger liability, so NAV ignores it
  until paid; the equity write-down (5% of equity) is the only booked loss.
- **COOP-08**: `pay_coop_call` reads only `coop_call_default_cents:<current year>` and takes
  no argument, so a default carried into the next crop year can never be paid;
  `settleOverdueCoopCalls` also ignores the item's due date and stamps the default with the
  current year, so a future-year call can be defaulted early and attributed to the wrong
  year.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Once-only default by key | `#applyCoopCallDefault` 203-209 | source-verified |
| Capped equity write-down | 210-232 | source-verified |
| Standing/reputation hit | 263-274 | source-verified |
| Debt is a funds memo | 233-238; `#coopCallDebtKey` | source-verified |
| Debt is year-scoped | `pay_coop_call` 2496-2500 | source-verified |

## Verdict

Partially functional: the default is applied once with equity and standing consequences, but
the defaulted obligation is off-ledger and can be stranded at the year boundary.
