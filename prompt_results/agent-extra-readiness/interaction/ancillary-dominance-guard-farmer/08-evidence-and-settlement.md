# Stage 8 — Evidence and settlement (verdict)

Final determination for "dominance guard holds and capped calls settle real cash".

## Evidence standard applied

**No fixed-seed probe was run**: `bun` is unavailable in this shell, so no observed response sequence or cash delta is claimed. Findings are source-verified by helper definition, tool handler and dispatcher chain.

## What works

- `ancillaryDominanceGuard`, `phaseAncillaryCapCents` and `cappedAncillaryIncomeCents` all have live callers in `record_ancillary_income` (`finance.ts:2124, 2136, 2142`).
- Phase and season caps are hard arithmetic ceilings on `recordedCents` (`:2143-2147`), so ancillary income cannot dominate a season beyond four million cents.
- Capped calls post balanced ledger entries and sync cash (`:2229-2313`) and return `OK` with `cappedCents` (`:2354-2373`).
- Capped calls are not failures, so `dispatcher.ts:1564-1572` does not increment strikes; no wrongful lockout.

## What does not work

1. The agent cannot see cap headroom before acting; `observe-views.ts:1106` mislabels booked income as `capCents` and no strike view is exposed (F1).
2. A fully capped call with no costs returns `OK` and `recordedCents: 0` with no posting (`:2207-2227`) — a silent zero-income success (F2).
3. Night ancillary calls use the `evening` cap, making the published `night` cap unreachable through the tool (F3).

## Overall verdict

**The narrow systems lens passes mechanically.** The cap-and-settle behavior is live, observable after the fact, and does not trip the lockout. The remaining work is read-side honesty and edge-case response codes.
