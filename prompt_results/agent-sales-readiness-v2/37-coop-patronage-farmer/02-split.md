# Stage 2 - Split: does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half cash and half equity?

**Question:** does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half in cash and half
in equity?

**Stage verdict: PASS.** The split is exact up to one odd cent (which always goes to cash), and both
live callers - the co-op delivery tool and the Night transfer - use the same constant and helper.

## Authorities

- **Doc:** `lat.md/community-welfare.md#Cooperatives` - "`PATRONAGE_CASH_PCT` splits patronage cash"
  and "`PATRONAGE_CASH_PCT` pays half the patronage in cash"; equity carries the 15% haircut.
- **Doc:** `lat.md/marketing-channels.md` - co-op deliveries and patronage distributions.
- **Code:** `src/farmbench/engine/coop.ts:10` `PATRONAGE_CASH_PCT = 0.5`;
  `coop.ts:68` `patronageSplitCents(totalCents, cashPct = PATRONAGE_CASH_PCT)`.

## Live-caller chain (source-verified)

1. `src/farmbench/tools/registry/community.ts:748` - `deliver_to_coop` (registered at
   `community.ts:511`) calls `patronageSplitCents(patronageCents(conformingBushels,
   COOP_PATRONAGE_CENTS_PER_BU))`; the cash leg posts `cash` debit / `coop_patronage` credit
   (`:752-769`) and the equity leg posts `coop_equity` debit / `coop_patronage` credit (`:771-789`),
   then writes `coop.equityCents`, `cashPatronageCents`, `deliveredBushels` and
   `patronizedBushels` (`:815-824`).
2. `src/farmbench/engine/finance/transfers-night.ts:87` - `patronageNight` calls
   `patronageSplitCents(totalPatronage, PATRONAGE_CASH_PCT)`; see
   [04-night-posting.md](04-night-posting.md) for why this second caller sees no volume.

There is no third caller. `coopPatronageCents` (`coop-system.ts:51`) wraps the same rate for the
Night path; the delivery path calls `patronageCents` directly with the same published constant.

## Probe evidence (runtime-probed, `--seed 1`)

Pure helper:

```
patronageSplitCents(0)     -> {cash:0,    equity:0}
patronageSplitCents(999)   -> {cash:500,  equity:499}
patronageSplitCents(1000)  -> {cash:500,  equity:500}
patronageSplitCents(1001)  -> {cash:501,  equity:500}
patronageSplitCents(12345) -> {cash:6173, equity:6172}
```

One staged 100-bu corn lot delivered to the co-op through `deliver_to_coop`:

```
priceCentsPerBu: 460, conformingBushels: 100
patronageCents: {cashCents: 250, equityCents: 250, totalCents: 500}
cash:   9,900,000 -> 9,946,250   (46,000 grain + 250 cash patronage)
equity: 100,000   -> 100,250
coop NAV bucket: 85,000 -> 85,213   (213 = round(250 x 0.85))
coop_patronage income balance: 500
deliveredBushels: 100, patronizedBushels: 100
```

## Findings

- **No split defect.** Cash is `round(total x 0.5)` and equity is `total - cash`, so the two legs
  always sum to the total and the odd cent goes to cash (500/499 for 999c). The documented "half"
  holds.
- Cross-reference [04-night-posting.md](04-night-posting.md) finding N2: because the delivery path
  increments `patronizedBushels` in the same call that pays the split, the year-end split has no
  eligible bushels left.
- 100 bushels at the published 5c/bu rate is 500c total, about 1.1% of the 46,000c grain revenue;
  the equity half is only 0.5%. The mechanic is real but economically thin.
