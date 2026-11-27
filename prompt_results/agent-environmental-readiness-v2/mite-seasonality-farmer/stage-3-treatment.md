# Stage 3 — Treatment (mite seasonality)

**Intent.** Does `manage_bees treat` reduce mites and impose a withdrawal period?

**Source-verified chain.** `manageBeesTreat` (`registry-livestock-bees-actions.ts:449`) refuses inactive colonies, concurrent treatment/withdrawal (`:471-480`), and — without `force` — treatment with honey supers on (`LABEL_VIOLATION`, `:481-495`). It consumes a `mite-treatment` inventory lot (available via `order_input`; `input-market.ts:262`), computes `miteLevelAfterTreatment = miteLevel*(1 - immediateEfficacy 0.83)` (`:558-560`) and `honeyWithdrawalUntilTick = ticks + (mite_treatment_days 42 + mite_post_treatment_withdrawal_days 14)*4` (`:561-564`). `createApiarySystem` applies immediate knockdown after 8 ticks and cumulative efficacy 0.92 at `mite_treatment_days*4` (`bees.ts:1202-1236`), prorated by accumulated growth. Alerts surface active withdrawal (`bees.ts:813-823`).

**Caveat (Low).** Caller-supplied `efficacy`/`withdrawalDays` are ignored and reported (`registry-livestock-bees-actions.ts:536-538`) — correct authority, but the agent cannot shorten the 56-day hold by argument. Fix: none needed; document in the tool schema.

**Verdict:** real dose consumption, mite reduction and withdrawal mutation; no dead end.
