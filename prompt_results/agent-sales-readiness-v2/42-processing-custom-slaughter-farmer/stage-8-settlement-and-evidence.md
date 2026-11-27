# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show dressed value landing in cash?

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- The baseline's `livestock_cull_auction` scenario calls `cull_livestock` (`scripted.ts:1216-1226`), not `send_to_processing`; no scenario exercises a processing receivable.
- Cash chain is source-verified only (`markets.ts:1364-1392` → `market-system.ts:862-906`).
- Fixed-seed probe blocked by EIO (README Probe note).

## Verdict

GAP — no committed artifact proves the receivable-to-cash conversion.

## Finding (MEDIUM)

No reference-year scenario sends an animal to processing and waits for the fourteen-day payout.

**Evidence:** scripted.ts:1216-1226; scripted-year-baseline.json

**Fix:** Add a `processing_receivable` scenario that calls `send_to_processing`, advances 14 days, and asserts the `receivables`→`cash` entry and herd reduction.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
