# 31 - Haul booking queue farmer

**Entity:** check remaining daily slots, rank destinations by freight and wait, book a delivery, haul the load, and verify queue wait and missed windows changed standing.

**Lens:** 5,000-bushel daily slots, freight and queue wait, with missed windows hitting standing.

## Verdict

- **Overall: Partially functional.**
- **Technical result:** the booking cap is enforced at `schedule_delivery` per receiving key, `haul_load` requires and consumes a same-day booking and charges freight, `rankHaulDestinations` is live and changes the chosen buyer, and `applyDeliveryWindowMisses` runs on the Night path and docks standing plus an 8c/bu penalty.
- **Economic result:** queue wait is priced as an idle **cash cost**, not a scheduling delay, so a "real wait that delays settlement" is only half true. The prompt's "5,000-bu global cap for both tools" premise is stale: the real cap is the per-buyer catalog receiving band, with 5,000 as fallback. No 365-day run was performed (fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days).

### Enhancement pass

Re-verified by source reading only (no harness run; runtime not re-probed). Verdict unchanged: **Partially functional -> Partially functional**. Counts: **2 confirmed / 1 corrected / 0 invalidated / 0 new**. H31-1 and H31-2 still reproduce. H31-3 was corrected: the on-time +2 branch is unreachable in the elevator/spot paths, but the co-op delivery path (community.ts:768-770) does call the helper with `daysLate = 0`, so the branch is not globally dead.

## Files

- [stage-1-2-orientation-daily-cap.md](./stage-1-2-orientation-daily-cap.md)
- [stage-3-4-ranking-queue.md](./stage-3-4-ranking-queue.md)
- [stage-5-6-booking-missed-windows.md](./stage-5-6-booking-missed-windows.md)
- [stage-7-8-standing-settlement.md](./stage-7-8-standing-settlement.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)
