# Stage 2 - Split

**Question:** does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half in cash and half in equity?

**Answer:** yes modulo one-cent rounding, and the live split is at delivery, not at Night.

## What works (source-verified)

- `patronageSplitCents(total, cashPct = PATRONAGE_CASH_PCT)` returns `cashCents = round(total × cashPct)` and `equityCents = round(total) − cashCents` (`src/farmbench/engine/coop.ts:73-89`); `PATRONAGE_CASH_PCT = 0.5` (`:14`).
- Live callers: `deliver_to_coop` splits `patronageCents(conformingBushels, COOP_PATRONAGE_CENTS_PER_BU)` and posts both legs - cash debit `cash` / credit `coop_patronage`, equity debit `coop_equity` / credit `coop_patronage` - and raises `coop.equityCents` by the equity half (`src/farmbench/tools/registry/community.ts:742-783`, `:807-818`). `patronageNight` calls the same split (`src/farmbench/engine/finance/transfers-night.ts:87`).
- The checked-in tests `tests/unit/sales-tails-coop.test.ts:86-101` and `tests/unit/tools/wave-c-coop.test.ts` assert the split and equity sum (read, not run).

## What is broken or missing for an agent

### C37-01 - The Night split never has eligible bushels

`patronageNight` computes `eligibleBushels = deliveredBushels − patronizedBushels` (`transfers-night.ts:83-86`). `deliver_to_coop` is the only writer of `deliveredBushels`, and it increments `deliveredBushels` and `patronizedBushels` by the same `conformingBushels` in the same update (`community.ts:814-817`). The difference is therefore always zero in any state the tool can produce, and the day-365 branch (`transfers-night.ts:72-176`) never posts. The checked-in Night tests only pass because they inject `deliveredBushels` without `patronizedBushels` (`tests/unit/engine/enh-night-exactly-once.test.ts:51-75`; `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:380-414`), a state the delivery path cannot create.

**Why it matters:** there are two patronage authorities (delivery and Night) for the same event, and the documented Night distribution is dead. The once-keys, `lastPatronageYearIndex` and `COOP_PATRONAGE` notice are unreachable.

**Fix:** choose one authority. Either pay only at Night (delivery records delivered bushels without paying or marking patronized) or pay only at delivery (remove the Night split and its keys/notice, and document the day-365 branch as legacy). Add a regression that a real delivery followed by Night posts nothing twice.

### C37-05 - An odd-cent total is not split exactly in half

For an odd total, `round(total × 0.5)` gives the extra cent to cash (5 -> 3 cash / 2 equity, `coop.ts:83-87`). The split is documented as half-and-half. **Fix:** state the rounding rule (or floor cash and give the remainder to equity) in `patronageSplitCents`' doc.

## Evidence

- Source symbols: `patronageSplitCents`, `PATRONAGE_CASH_PCT`, `patronageNight`, `deliver_to_coop`.
- Live-caller chain: `deliver_to_coop` (`community.ts:505`) -> split (`:742-744`) -> ledger (`:746-783`); Night: `finance-system.ts:181` -> `patronageNight` (`transfers-night.ts:62`).
- No dispatcher probe was run.
