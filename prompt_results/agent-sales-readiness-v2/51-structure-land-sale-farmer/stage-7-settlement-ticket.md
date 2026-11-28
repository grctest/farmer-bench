# Stage 7 — Settlement ticket

Both land and structure sales post balanced entries with engine-derived quotes and ignored caller prices.

**Verified `[SV][RP]`.** `sell_land` posts cash debit, `professional_fees` debit, `land` credit and `other_income` credit for gains (`leases.ts:868-898`), then removes the parcel and refreshes `finance.cashCents` (`:899-910+`). `sell_structure` posts cash debit, `structures` credit and `other_income`/`losses` balancing lines (`structures.ts:205-240+`). Seed-1 probes confirmed both paths with caller-supplied price keys present but ignored.

**Fix.** None.
