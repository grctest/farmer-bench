# Stage 8 — Evidence and settlement (verdict)

Final determination for "shared crew-day pool bounded and penalties consistent".

## Evidence standard applied

**No fixed-seed probe was run**: `bun` is unavailable in this shell, so no observed booking sequence or forfeiture posting is claimed. Findings are source-verified by definition and live-caller chain.

## What works

- Seeded per-week/per-service physical pool and NPC drawdown (`contractor-capacity.ts:121-175`).
- `bookedCrewDaysForWeek` accumulates all enterprises' scheduled bookings into `contractorContext` (`machinery.ts:495-522`).
- `bookContractor` caps reservations by both adjusted and physically free crew-days and refuses with `CONTRACTOR_UNAVAILABLE` plus a physically validated next week (`contractor-capacity.ts:352-415`).
- Cancellation uses the single 25% rule with a balanced ledger posting (`machinery.ts:3056-3102`; `coop-system.ts:501-530`).

## What does not work

1. Future-year bookings are invisible to the current-year drawdown filter (`machinery.ts:505-506`).
2. Unaffordable cancellation is refused before `settleBookingForfeiture`, so the documented standing hit for an unaffordable forfeiture (`coop-system.ts:496-499`) never fires via the tool.
3. The 25% constant is duplicated in `coop-system.ts:481` and `contractor-capacity.ts:102`.

## Overall verdict

**The narrow systems lens passes.** Shared-pool bounds and cancellation penalties are live, state-derived and enterprise-neutral; the gaps are cross-year scoping and duplicated/ unreachable secondary effects.
