# Stage 8 — Evidence and settlement

**Question:** over a fixed-seed 365-day year, is there observable evidence that pre-expiry flagging protected decisions?

**Source-verified assessment — partial; no runtime probe.** `bun` is unavailable, so no `--seed 1` run was executed and no observed alert counts are claimed. From source:

- imagery warnings are generated two days before expiry and surfaced through `observe-views.ts`/`get_imagery_status`, with `PRECONDITION_FAILED` guarding a stale prescription;
- letters warn from arrival and expose `daysToDue`, `overdue` and `manage_mail`;
- advice exposes `expiresAt` but has no pre-alert; expiry is enforced only on use (`STALE_ADVICE` / `adviceSaleDecision`);
- all dated artifacts share `infoNotExpired`, so a single fix propagates.

An agent that only follows alerts would discover expiring imagery and letters in time, but would not be warned about an advice read until it tries to reuse it. That is the only place where the "flagged before expiry" guarantee fails.

**Verdict:** partial. **Fix:** implement the `adviceAlerts` helper from stage 6 and archive a fixed-seed observation showing its `daysToExpiry` field before the read lapses.
