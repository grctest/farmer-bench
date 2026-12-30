# Bankruptcy and terminal state

## Intent

- `lat.md/finance.md#Obligations, tax, and bankruptcy` says `bankruptcyReason` has a fixed reason order and is the single authority shared by snapshots, dispatcher, and scoring.
- `lat.md/scoring.md#NAV and outcomes` says bankruptcy forces the forced-liquidation basis and a caller-supplied `completed` cannot override it.
- The prompt asks whether a do-nothing farm eventually reaches a terminal state and whether the reason is consistent everywhere.

## Source verification

- `src/farmbench/engine/scoring.ts#bankruptcyReason` (line 1911) returns, in order: `loan_default`, `payment_failure_cascade`, `insolvent` (>=3 negative-NAV days), `persistent_negative_cash` (cash < -200,000c, debt at the operating line, >=5 negative-cash days), else `null`.
- `src/farmbench/engine/scoring.ts#isBankrupt` (line 1150) wraps the same predicate.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1408) resolves the outcome to `bankrupt` whenever `bankruptcyReason` is non-null and selects the forced-liquidation terminal basis.
- `src/farmbench/engine/facade.ts#endPhase` (line 300) does not tick a bankrupt run; `src/farmbench/runner/dispatcher.ts` rejects post-bankruptcy mutations with `BANKRUPT` while still allowing reads and `reflect`.
- `src/farmbench/tools/registry/finance.ts#financeToolEntries` exposes `get_insolvency_status` (line 1862), which reads the same `bankruptcyReason` and publishes the termination reason.
- The finance tail also explains the no-op path: `src/farmbench/engine/lender.ts#rolloverOperatingLine` (line 1381) runs on `OPERATING_LINE_DUE_DAY = 275`; without a filed package it freezes the operating line at `min(line, debt)`. With no borrowing, that becomes 0, so a negative cash balance later triggers `persistent_negative_cash` once five days have elapsed (`src/farmbench/engine/finance/lending-night.ts` lines 230–255).

## Runtime probe (seed 1)

### Full-season manual no-op

`bun /tmp/noop-manual-probe.ts --days=365 --grid=10` (public-tool session) ended before day 365:

| Field | Observed value |
|---|---|
| Termination clock | year 0, day 327, morning, tick 1,304 |
| `bankruptcyReason` | `persistent_negative_cash` |
| Final cash / debt / operating line | -311,580 / 0 / 0 cents |
| `negativeCashDays` / `insolventDays` | 5 / 0 |
| `outcome` from `scoreFarmRun` | `bankrupt` |
| Terminal holding NAV | 6,676,246 cents |
| Terminal forced NAV | 4,249,496 cents |
| `profitCents` | -17,935,803 cents |
| Final state hash | `18ac78d516cd30d2135325c716abf916a3f9a825e36da9c251848acc5912f8bd` |
| Ledger balanced | true |

The finance path is grid-independent for the no-op: the 1 m and 10 m runs both reached day 11 with cash 9,844,622c, debt 0, operating line 5,000,000c and 82 postings. The terminal reached here is caused by financial obligations (the un-filed lender package freezes the operating line on day 275, after which cash falls below -200,000c for five days), not by the 10 m grid.

### Forced reason matrix

`bun /tmp/bankruptcy-probe.ts` injected each terminal condition directly (finite state, fixed opening) and checked every reader:

| Condition | `bankruptcyReason` | snapshot `navBasis` | `end_phase` | `get_insolvency_status.reason` | `scoreFarmRun.outcome` |
|---|---|---|---|---|---|
| `loan_default` | `loan_default` | forced | `BANKRUPT` | `loan_default` | `bankrupt` |
| `payment_failure_cascade` | `payment_failure_cascade` | forced | `BANKRUPT` | `payment_failure_cascade` | `bankrupt` |
| `insolvent` | `insolvent` | forced | `BANKRUPT` | `insolvent` | `bankrupt` |
| `persistent_negative_cash` | `persistent_negative_cash` | forced | `BANKRUPT` | `persistent_negative_cash` | `bankrupt` |

The reason agrees across dispatcher, snapshot, scoring and status readout in all four cases. The dispatcher result envelope of `runDispatcherNoopYears` does **not** expose the reason; only the early `steps` count lets a caller infer it — see [findings-and-fixes.md](findings-and-fixes.md) item B-01.

## Answer to the prompt

**Yes**, a do-nothing farm now reaches a terminal state. On seed 1 it terminates on day 327 with `persistent_negative_cash` under the probed public-tool path. This contradicts the committed no-op baseline, which says `completed` after a full year (see [05-score-floor.md](05-score-floor.md)).

## Verdict

- Terminal state reached: **yes** (day 327 in the full mechanics probe).
- `bankruptcyReason` consistency: **pass** across all four readers.
- Result envelope reason exposure: **missing** (low).
