# Stage 4: Labour

Is `directLabourCostCents` deducted as a real cash cost of packing and delivery?

## Design intent

lat.md/marketing-channels#Direct channels: labour charged at 1,800 cents/hour times minutes/60.

## Source-verified evidence

- `directLabourCostCents` (`direct-channels.ts:129-144`, `DIRECT_LABOUR_CENTS_PER_HOUR` at `:12`) is called at `market-channels.ts:748` and `:949`.
- Both branches post a `labor` debit / `cash` credit ledger entry (`:802-828`, `:972-998`) and require `labourCents <= cash` before selling (`:749-755`, `:950-956`).
- Net revenue is reported as `channelRevenue - labourCents` (`:876`) or `sale.revenueCents` after the posting (`:1058`).

## Verdict

WORKS — labour is a real cash debit, not a memo.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
