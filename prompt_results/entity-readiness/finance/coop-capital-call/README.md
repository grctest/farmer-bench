# Co-op capital call and default — entity audit

**Entity:** the engine-issued co-op capital call, its deferrals, member payment and default write-down.
**Overall verdict:** **Partially functional**. (original verdict -> enhanced verdict: Partially functional -> Partially functional)
**Enhancement pass:** re-verified against current source (runtime not re-probed; seed 42, current ruleset, "standard diversified farm", 365 days). Counts: **5 confirmed / 1 corrected / 0 invalidated / 1 new**. COOP-04 is corrected: `pay_coop_call` (`registry/finance.ts:2244-2325`) does repay the default marker, though NAV still omits it. NEW-01 records that the marker is year-scoped and becomes unpayable after rollover. No verdict change.
**Technical result:** the day-30 engine issue, integer-cent sizing, Night payment and once-only default write-down exist. But a member-scheduled call can coexist with the engine call, and settling two calls on the same day loses one equity increment in persisted state while both cash debits post.
**Economic result:** partially viable. A single call behaves correctly (cash → co-op equity, default → bounded equity write-down + standing hit), but duplicate calls and an unscored default-debt marker distort the economics.

**Fixed evidence setup:** seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days. Runtime behaviour is **not re-probed**.

## Documents
- [stage-1-identity-and-authority.md](stage-1-identity-and-authority.md)
- [stage-2-amount.md](stage-2-amount.md)
- [stage-3-deferral.md](stage-3-deferral.md)
- [stage-4-payment.md](stage-4-payment.md)
- [stage-5-default.md](stage-5-default.md)
- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 2 High / 3 Medium / 1 Low
- [verification.md](verification.md)
