# Stage 8 - Settlement and evidence: does the value land?

## Source-traced value flow

1. Offer: `post_custom_offer` writes an applications entry (no cash).
2. Settlement (`record_ancillary_income`): `cash` debit `netCents`, expense debits (fuel/labour/repairs/contractor expense), `custom_work` credit `recordedCents`, `losses` debit `liabilityCents`, once-keyed by work evidence / late key (`finance.ts:2995-3010`).
3. Settlement (`accept_custom_job`): `cash` debit `netCents`, `custom_work` credit `netCents`, `losses` debit / `cash` credit `liabilityCents` (`custom-job-market.ts:430-455`), plus standing and a contractor work order.
4. Standing: reputation and neighbour standing deltas (Stage 6).
5. Caps: truncated gross, recorded in per-tool counters.

The value lands in cash and standing; it is not notice-only.

## Fixed-seed evidence

The prompt asks for a `--seed 1` 365-day probe. This batch is source-only, so no probe was run and no observed transcript is claimed; runtime is **not re-probed**. A reproducible probe would be: seed 1, `post_custom_offer`, complete a harvest work order, call `record_ancillary_income`; separately `accept_custom_job` the same posted offer; compare cash, `custom_work` totals and `get_reputation`/`get_community` before and after, and check the phase/season counters in both state slices.

## Assessment

Settlement is real and once-keyed within each path, but the two paths keep separate cap and dedupe ledgers (F1, F3), lateness is caller-attested (F2), and the neighbour penalty is doubled on one path (F4).
