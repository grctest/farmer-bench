# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show premium, mark and margin call
landing in cash, receivables, NAV or buyer standing, or is the option book
cosmetic?

## What the source shows

- Premium, short margin and exchange fees post to the ledger at open; margin
  calls debit cash each Night; settlement posts realized cash and releases
  margin. `finance.cashCents` is recomputed from the ledger each time.
- Marks persist on positions and feed `nightlyPositionMarks`; NAV sees the
  margin asset and any marketing P&L through the ledger.
- The underlying close is the deterministic market path, so option marks are
  reproducible per seed.
- No committed `--seed 1` artifact isolates an option trade or margin call; no
  targeted probe was run here.

## Verdict

**Works, evidence gap.** Cash effects are real and reconciled; the missing
evidence is a probe of the margin-call → forced outcome path, which F1 shows is
incomplete.

## Evidence

Source-verified: `tools/registry/advanced-systems.ts`,
`engine/market-system.ts#postOptionMarginCalls`, `#markOptionsToMarket`.
Committed-artifact: `lat.md/enterprise-economics.md` "Options and negotiation".
Runtime-probed: none.
