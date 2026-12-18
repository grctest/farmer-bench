# Stage 3 - Haircut and delay

Status: **PARTIAL**. The 50% haircut is live and drives the posted amount. The 30-day delay
drives nothing.

## What the docs say

- `lat.md/marketing-channels.md` - `BUYER_DEFAULT_HAIRCUT_PCT` prices a permanent default loss
  at the published recovery rate; `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` is the delay before the
  farm's collection attempt lands.

## What the code does (live path)

- `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`:148`) is read
  only at `marketing-contracts.ts:881-884`:
  `haircutCents = buyerDefaults ? round(receivable * 0.5) : 0; paid = receivable - haircut`.
- The posting (`:885-912`) debits `cash` for `paidCents`, debits `marketing` for `haircutCents`
  and credits `receivables` for the full `receivableCents` - a balanced entry that realizes the
  loss immediately on the payment day.
- `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:156`) is read only at `:944-946` to date a
  collection item, and that item is created only when `recoverableCents > 0` (`:947-967`).
  With recovery 0 it is never created; the `COLLECTION_PENDING` notice (`:1000-1010`) is
  therefore unreachable and `BUYER_DEFAULT_WRITE_OFF` (`:1012-1023`) always fires instead.

## Runtime evidence (seed 1)

Probe `/tmp/opencode/probe-default-appeal.ts` on a 30,000c receivable:

```
cash delta 15000
blacklistedBuyers [ "probe_elevator" ]
notices [ "BUYER_DEFAULT", "BUYER_DEFAULT_WRITE_OFF" ]
```

Half the receivable is paid in cash at the payment day; the other half is written off in the same
entry. No 30-day cash timing exists.

## What works

- The haircut constant genuinely drives the posted amount, the ledger balances, the receivable is
  zeroed and the contract status is updated (`:920-935`).
- NAV is affected: `receivables` is an asset priced at par (`src/farmbench/engine/scoring.ts:133`,
  `:901`), so clearing it against 50% cash plus a marketing debit reduces NAV by the haircut.

## What is broken or missing

- The delay is a published constant with no effect. An agent cannot observe a delayed receipt
  because none exists.
- The write-off is permanent, so the "collection attempt" is purely cosmetic even in the notice
  text.

## Fix

- Decide the intended model: (a) keep the permanent 50% loss, remove the delay/collection code and
  say so in `marketing-channels.md`; or (b) add a real delayed collection with a calibrated
  recovery share, so `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` moves cash timing.
