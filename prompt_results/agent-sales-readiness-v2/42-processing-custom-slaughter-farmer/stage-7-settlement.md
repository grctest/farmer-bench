# Stage 7: Settlement

Does `settleDueProcessing` convert the fourteen-day receivable into real cash?

## Design intent

lat.md/finance-night#Lending and covenants: due receivables collected on the Night sweep.

## Source-verified evidence

- `settleDueProcessing` (`src/farmbench/engine/market-system.ts:862-906`) is called at `:324`; it filters `kind: 'processing'` items due on/before `now`, posts `cash` debit / `receivables` credit and removes the scheduled item.
- `send_to_processing` creates the matching scheduled item with `dueDay = slot.slotDay` and a 14-day default pickup day (`markets.ts:1082-1086,1364-1375`).

## Verdict

WORKS — the receivable is real and collected into cash on the Night path.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
