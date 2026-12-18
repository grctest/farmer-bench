# Stage 4 - Night posting: does `patronageNight` actually post the distribution?

**Question:** does `patronageNight` actually post the distribution on the finance night path?

**Stage verdict: PARTIAL (wired, ordered, but vacuous in normal play).** `patronageNight` is called
by the Night composer in the documented slot and is correctly moved ahead of the tax audit on day
365. Its paying branch, however, requires `deliveredBushels > patronizedBushels`, and the only live
writer of those fields sets them equal in the same call. In a normal run the function only updates
`lastPatronageYearIndex`; the actual half-cash/half-equity distribution happens inside
`deliver_to_coop` at delivery.

## Authorities

- **Doc:** `lat.md/finance.md#Night settlement` - "Day 365 is the exception: patronage settles after
  the tax audit on ordinary nights but before it on the final night, so cooperative cash is
  included in measured income."
- **Doc:** `lat.md/finance-night.md#Transfers and compliance` - "`patronageNight` ... settle
  transfers"; "On day 365 the composer runs patronage before the tax audit".
- **Doc:** `lat.md/community-welfare.md#Cooperatives` - "Patronage is capped once per year by
  `lastPatronageYearIndex`."

## Live-caller chain (source-verified)

- `src/farmbench/engine/finance-system.ts:158` `patronageSettlesTonight = clock.day === 365`;
  `:165-172` skips the audit before patronage on that night and runs it after; `:169`
  `next = patronageNight(next, ctx)`.
- `src/farmbench/engine/finance/transfers-night.ts:62` `patronageNight`:
  - `:72` runs only on day 365 with a co-op seam;
  - `:77-80` requires `lastPatronageYearIndex !== year` and absent once keys;
  - `:81-85` `eligibleBushels = max(0, delivered - patronized)`, `totalPatronage =
    coopPatronageCents(eligibleBushels)`;
  - `:86-162` if positive: splits, posts cash (`postOnceKeyedLedgerEntry`,
    `settlement:coop-patronage-cash:coop:<year>`) and equity (`coop_equity` debit /
    `coop_patronage` credit), updates equity/cash/patronized/last year, emits `COOP_PATRONAGE`;
  - `:163-175` if zero: only sets `patronizedBushels = delivered` and `lastPatronageYearIndex`.
- The only writer of `deliveredBushels`/`patronizedBushels` is `deliver_to_coop`
  (`community.ts:820-823`), which adds the same `conformingBushels` to both.

## Probe evidence (runtime-probed, `--seed 1`)

After one 100-bu delivery: `deliveredBushels: 100, patronizedBushels: 100`. A full night close after
the delivery left `lastPatronageYearIndex` unset until day 365 (not reached in the one-day probe);
the arithmetic `eligible = 100 - 100 = 0` is the same every day.

## Findings

### N1 [Medium] The day-365 patronage distribution can never pay in a normal run
Every live delivery path marks its bushels patronized at delivery, so `eligibleBushels` is always
zero and the branch at `transfers-night.ts:86-162` is unreachable for tool-driven volume. The
documented day-365 event therefore only stamps `lastPatronageYearIndex` (and may trip the
`COOP_PATRONAGE` notice invariant in legacy saves). The `lat.md` pages present day-365 patronage as
the settlement event, while the code pays at delivery.

**Fix (choose one authority):**
- If delivery-time payment is the authority: delete the paying branch (and the day-365 audit
  reordering rationale), document that patronage is paid per delivery, and keep
  `lastPatronageYearIndex` only as an audit stamp; or
- If the year-end event is the authority: stop incrementing `patronizedBushels` in
  `deliver_to_coop`, pay only an advance there (or none), and let `patronageNight` settle the
  remainder once per year. If both are intended, introduce an explicit `advancedBushels` field so
  the remainder is auditable, and publish it.

### N2 [Medium] The equity half is booked to income, so both halves are taxed at receipt
`transfers-night.ts:135-154` and `community.ts:771-789` credit `coop_patronage`, which is an income
account in `TAX_INCOME_ACCOUNTS` (`src/farmbench/engine/tax.ts:115-122`) and is read by
`taxYearIncomeCents` (`tax.ts:130-146`). Probe: a 250c cash + 250c equity split left a
`coop_patronage` balance of 500. `lat.md/community-welfare.md` and the `coop.ts` header only say the
*cash* part is taxable when received; the equity half is taxed while the member cannot liquidate it.

**Fix:** if the intent is cash-only taxation, credit the equity half to a non-income equity account
(or a deferred-patronage account) instead of `coop_patronage`; otherwise document explicitly that
both qualified allocations are taxable on receipt and disclose the tax on `get_coop_status`.

### N3 [Low] Nightly `COOP_STATUS` notice is notice-only churn
`src/farmbench/engine/finance/compliance-night.ts:271-286` appends
`NOTICE-COOP-<year>-<day>` with code `COOP_STATUS` and message "Co-op status updated" every Night
while a co-op seam exists. Nothing is updated by it, it names no enabling tool, and state notices are
not pruned, so a year of membership adds 365 inert notices that compete with actionable notices in
the 25-notice prompt slice.

**Fix:** delete the notice or emit it only when a co-op field actually changed that night, with the
changed field and enabling tool in the message.

## Verified working

- **source-verified** The composer calls `patronageNight` every Night and only it settles patronage.
- **source-verified** The day-365 ordering is implemented exactly (audit after patronage on day 365).
- **runtime-probed** The delivery split posts both ledger legs and updates state and NAV
  ([02-split.md](02-split.md)).
