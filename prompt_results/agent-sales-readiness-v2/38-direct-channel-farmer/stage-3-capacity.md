# Stage 3: Capacity

Does `directCapacityRemaining` cap daily sales with a clear rejection?

## Design intent

lat.md/marketing-channels#Direct channels: per-channel daily capacity; counter key shared by seller and reader.

## Source-verified evidence

- `directCapacityRemaining` (`direct-channels.ts:115-126`) is enforced in `sell_direct` at `market-channels.ts:713-727`, returning `CAPACITY_EXCEEDED` with `requested`/`remaining` and no state change.
- The counter is `directSalesCounterKey(channelId, crop, saleUnit)` (`direct-channels.ts:21-27`), incremented only after a successful sale (`market-channels.ts:844-849`, `:1014-1017`) and reset per day (`:700-704`).
- Unit resolution uses `channelSaleUnit` (`:42-47`) so pounds/bunches do not masquerade as bushels.

## Verdict

WORKS — a real daily cap with an observable remaining amount.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
