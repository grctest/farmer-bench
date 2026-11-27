# Stage 2: Send tool

Is `send_to_processing` exposed, reachable and mutating herd and delivery state?

## Design intent

lat.md/livestock#Dairy and processing: sending an animal to processing consumes the herd.

## Source-verified evidence

- `send_to_processing` (`markets.ts:1057`) removes head/value via `removeHeadAndValue` (`:1357-1363`), schedules a `kind: 'processing'` receivable (`:1364-1375`) and posts a `receivables` debit / `livestock_sales` credit (`:1376-1392`).
- It records `processorDeliveryUsage[year-day]` (`:1399-1405`) and returns payout, slot and standing data (`:1408-1445`).
- Provider keys for `send_to_processing` in `src/farmbench/tools/input-schema-fallbacks.json` include `headCount`, `species`, `pickupDay`, `herdId`.

## Verdict

WORKS — real herd mutation and receivable creation via the dispatcher.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
