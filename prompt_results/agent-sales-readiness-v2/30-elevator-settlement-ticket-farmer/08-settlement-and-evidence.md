# Stage 8 - Settlement and evidence

Question: *does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?*

Verdict: **The mechanic is not cosmetic, but the 365-day evidence is incomplete.** A fixed-seed settlement lands real cash, moves NAV, and persistently raises buyer reputation. A full 365-day dispatcher replay was not re-run because it costs hours at the measured per-phase rate, and the only committed year artifact does not call `settle_elevator` (and its elevator row is stale).

Design-doc basis: `lat.md/scoring.md` (Season orchestration; NAV and outcomes), `lat.md/season-workflows.md` (Planning; Attempt execution module), `lat.md/simulation.md` (Phase clock; Determinism), `lat.md/runner-scripts.md` (Scripted runs and runners).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Yes | `settle_elevator` |
| Reachable | Yes | dispatcher probe |
| Executed | Yes | settlement + one full day/Night pass |
| Effective | Yes | cash `+460,000` (dry), `+436,912` (wet), `+391,000` (bin-mixed) |
| Observable | Partial | sales observation pruned (F-01) |
| Settled/durable | Yes | settlement record and cash persist through the Night pass; reputation `50 -> 52` |
| Repeatable/economical | Yes | replay refused; one probe per case |
| 365-day horizon | **Not re-probed** | measured ~7-8 s/phase; compute constraint |

## Probe evidence (`seed 1`)

`day-loop` (`bun /tmp/opencode/elevator-probe.ts day-loop`):

```
before     {cash 10,000,000, settlements 0}
afterSettle{cash 10,460,000, settlements 1, reputation 52}
afterDay   {clock {yearIndex 0, day 2, phase morning, ticks 4},
            cash 10,319,407, settlements 1,
            lastSettlement {ticketId "SETTLE-L-PROBE-Y-0-1-L-PROBE-Y",
                            lotId "L-PROBE-Y", yearIndex 0, day 1, netCents 460000}}
elapsedMs  28,917 for one day (4 phase ticks)
```

The cash drop after the day is the farm's ordinary Night obligations, not a reversal: the settlement record and its 460,000c are still there. Reputation rose by the documented sale gain (`recordSaleReputation`: `+1`, or `+2` at >= 50,000c revenue, `src/farmbench/engine/reputation.ts:251-259`).

`clock` mode: 4 phases = 32,695 ms (`~8.2 s/phase`). At that rate a 365-day, 1,460-phase dispatcher replay is roughly three hours, which the operator explicitly forbids for compute reasons. No full-year dispatcher run was attempted.

## Committed 365-day evidence

- `docs/reference/scripted-year-baseline.json` is a committed 365-day artifact (`driver: scripted_farm_year`, `days: 365`, seeds `1/2/3`). It proves a full season runs, but its `grade_moisture_settlement` row no longer matches the current engine (F-16): committed `finalHash e31d25ee...` and `openingNavCents 35,160,538` vs probe `b2523ec3...` and `22,515,878`. `profitCents` (`-6,296`) and `targetValueFlowCents` (`43,691`) do match, so the elevator economics are stable while the surrounding baseline drifted.
- `lat.md/runner-scripts.md:11` states the year driver "dries a wet harvest lot with `manage_storage` `dry_batch` before selling it through `sell_spot` with `scheduleHaul: true`; without drying and delivery the elevator rejects every lot and crop revenue stays at zero." So the 365-day script exercises the haul/delivery half of the elevator loop, but never `settle_elevator` (F-17).
- Receivables: the elevator settlement path is cash-only (`settlementAccount 'cash'`, `logistics.ts:1933`); there is no elevator receivable to land.

## What works

- Cash is real and reconciled to the ticket on every probe.
- Buyer standing moves on a sale and persists.
- NAV moves with the settlement (the scripted sale scenario reports `profitCents -6,296`; the settlement pays less than the lot's book value, which is the documented `min(book, quote)` rule).
- Replays are refused, so the value cannot land twice.

## What is broken or missing

1. **F-16 (Medium)** - the committed fixed-seed elevator evidence is stale against the current engine.
2. **F-17 (Medium)** - no 365-day scenario ever calls `settle_elevator`; the only non-test caller is the single-call reference scenario (`src/farmbench/runner/scripted.ts:781-788`).
3. **F-03 (High)** - the price that lands in cash is standing-inflated, so "value lands" overstates the correct amount for a trusted buyer.
4. The audit could not show a fixed-seed 365-day *settlement* replay within the compute budget; this document records that gap instead of claiming a year-long settlement result.

## How to fix

- Add an elevator leg (haul -> settle -> next-day persistence) to the scripted year and assert `elevator.settlements`, cash and reputation in `ScriptedRunResult`.
- Regenerate `docs/reference/scripted-year-baseline.json` and keep `reference:check` in the aggregate.
- Provide a cheap headless settlement replay (no full observation build) so a year-long settlement evidence run is minutes, not hours.

## Regression scenarios

- Positive: a seed-1 scripted year records at least one elevator settlement with a reconciled ticket, nonzero cash delta and a persisted settlement record at day 365.
- Negative: removing the elevator leg makes the year assertion fail; a stale reference hash fails `reference:check`.
