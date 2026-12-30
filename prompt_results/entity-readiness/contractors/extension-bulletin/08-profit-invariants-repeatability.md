# Stage 8 — Profit, invariants and repeatability

Evidence class: **source-verified** (no runtime probe). Fixed framing:
seed `eb-audit-2026`, default ruleset, `buildStartingState(catalog)`,
365 days on `yearIndex 0`.

## Invariants and persistence across the tick

- `assertAdviceState` (`invariants-extra.ts` line 1682) caps
  `adviceRequestKeys`/`pendingAdviceRequests`/`weatherSignalRequests` at 24,
  rejects duplicate keys, validates pending-request shape, validates delivered
  signal shape, and requires non-negative finite owner-hour counters.
- `advanceAdviceNight` (`market-advice.ts` line 394) delivers due requests,
  persists `deliveredSignals` (bounded at `MAX_DELIVERED_ADVICE_SIGNALS = 24`)
  and prunes pending lists; it is called from `createFinanceSystem`
  (`finance-system.ts` line 183).
- `recordAdviceRead` bounds `adviceReads` at 16.
- No deletion or double-post of cash exists at 0¢: `visitCostCents <= 0` skips
  the ledger posting entirely.

## Season reconciliation (source-derived)

With no subscriptions, each `extension_bulletin` read costs 0.25 owner-hours and
stages a 3-day lagged signal (price/yield/basis/hta/options/supply_shock/
buyer_reputation) or no signal (weather/equipment, `EB-07`).

- **The season blocks itself:** at 0.25 h/read the 16-hour guard
  (`adviceOwnerHoursToday + 0.25 > 16`) fires on the 65th read of the run and
  never resets (`EB-04`), so a full 365-day loop of daily reads is impossible.
- **Second season:** `resetAdviceVisitsForYear` resets only `adviceVisits`, not
  `adviceOwnerHoursToday`, so year 2 starts already blocked.
- **Decision value:** a fresh `price` signal can move a `sell_spot` quote by at
  most ±100 bps (`EB-01`); the published accuracy is not a directional
  probability (`EB-05`).
- **Outcome tracking:** `outcomeToDate` is matched only against resolved
  `forecasts` (topic/subject). `get_advice` writes no forecast record, so a
  season of `extension_bulletin` reads has no realized-outcome ledger
  (`EB-03`).

## Technical support vs economics

- **Technical support:** `Partially functional` — the read, lag, persistence,
  observation and invariants exist and run, but the owner-hour counter leaks
  (`EB-04`), lag delivery is one day late (`EB-06`) and weather/equipment reads
  never become decision-usable (`EB-07`).
- **Economics:** `Not verifiable` from source. No runtime probe was run; the
  only settlement bridge is the capped price multiplier (`EB-01`) and the
  accuracy is not calibrated to realized direction (`EB-05`). No claim of
  entity profitability is made.

## Gate: repeatable and economical — FAIL

The 16-hour counter permanently blocks repetition (`EB-04`), and economics
cannot be established from source (`EB-03`, `EB-05`).
