# Stage 9 — Profit, invariants and repeatability

**Scope.** Reconcile a fixed-seed 365-day year for `option position` through all cash flows, fees and
the final settlement, repeat a second year to prove the position and standing persist, and report
technical support and economics separately.

**Outcome:** source-level reconciliation closes to the cent and the state survives ticks/years. The
reported NAV does not close to the entry cash flow because of F-01. Entity profitability is **not
evidenced** (OP-05); no runtime probe was run.

## Cash-flow reconciliation (source-derived, fixed scenario)

Declared scenario: `realism_v1`, year 0 day 1, 365-day horizon, seed `option-position-audit-1`
(not executed). Symbolic ledger legs for one position:

- **Long open:** `marketing` Dr `P`, `cash` Cr `P` where `P = premiumCentsPerUnit × qty`; plus
  `cash` Cr `fee_open` (1 bp of `underlying × qty`, min 1¢).
- **Long at expiry (in the money):** `cash` Dr `intrinsic`; `marketing` Cr `intrinsic`; plus
  `cash` Cr `fee_settle`. If out of the money: no settlement posting (premium already expensed).
- **Short open:** `cash` Dr `P`, `marketing` Cr `P`; `margin` Dr `M`, `cash` Cr `M`
  (`M = round(strike × qty × margin_pct/100)`); plus open fee.
- **Short at expiry:** `margin` released back to `cash`; if assigned, `marketing` Dr `intrinsic` /
  `cash` Cr `intrinsic` (negative intrinsic moves cash the other way); plus settle fee.
- **Net for a long held to expiry:** `−P − fee_open + intrinsic − fee_settle`; for a short held to
  expiry: `+P − fee_open − intrinsic − fee_settle` (margin returns to cash).

Every leg is a balanced `postLedgerEntry` (`ledger.ts#postLedgerEntry` rejects an unbalanced
posting), so cash + accounts reconcile exactly: no leg double-books the premium
(`options.ts#optionSettlementCashFlowCents` returns `0` settlement cash for expiry).

## Technical support (source)

| Check | Source evidence | Result | Evidence class |
|---|---|---|---|
| Tick durability | `tick.ts#runTick` → `assertStateInvariants` (full hub when validation enabled) → `assertAdvancedSystemsState` → `assertOptions` → `assertOptionsPosition` | option rows, dates, status validated on every validated tick | source-verified |
| Ledger balance | `ledger.ts#assertLedgerBalanced`; `finance.cashCents = accountBalanceCents(ledger,'cash')` on every posting | source of truth is the journal | source-verified |
| NAV includes the position | `scoring.ts#collectRawSums` (margin bucket) → `market-system.ts#openPositionMarkToMarketCents` → `optionMarkValueCents` | included (but value wrong, F-01) | source-verified |
| Year boundary | `optionExpired` uses absolute `(year, day)`; `optionContractExpirySeries` rolls a passed series into `yearIndex + 1`; `advanceFinancialLifecycles` receives the current clock | expiry in a later year is tracked, not lost | source-verified |
| Second-cycle id uniqueness | `nextOptionPositionSequence` via `nextMonotonicSequence` scans retained ids | new ids never reuse a settled id | source-verified |
| Status persistence | settled rows are retained (`status` exercised/expired) and skipped by later passes; `assertOptionsPosition` accepts them | no double settlement | source-verified |
| Standing persistence | `reputation.counterparties` stored on `FarmState`; `assertStandingReloadRoundTrip` | standing survives snapshot/reload | source-verified |
| Observation after settlement | `get_options` lists settled positions; `buildObservation` only lists open ones (`optionsTotal` counts open) | disclosed | source-verified |

## Economic result

- **Not evidenced.** A source-only audit cannot establish that an autonomous 365-day agent earns a
  positive return on an option position, and no fixed-seed probe was authorized in this pass (OP-05
  remains open). Fees alone are 1 bp of the underlying notional each side (min 1¢); a long must
  overcome both fees and the premium to break even.
- **Defect impact:** the reported mark-to-market (F-01) does not reconcile to the price paid, so any
  measured "profit" taken from `get_options.pnlCents`/NAV would be distorted by the entry mark
  (a long ITM call books an unearned NAV gain; a long OTM loses ~80% of its premium on entry).

## Repeatability checks (source)

1. Open on day 1 → mark/persist on night 1 → auto-settle on day of expiry → status settled; a second
   settle returns `ALREADY_SETTLED`.
2. After year rollover, an option whose series rolled to next year is still listed (get_options)
   and still settles on its new expiry day.
3. A second opening gets `OPT-<year>-<day>-<sequence>` above every retained id.
4. Standing changes after year 0 persist and change the premium of a year-1 opening.

## Findings relevant to this stage

- **F-01 (High)** — NAV and `pnlCents` do not reconcile to entry cash.
- **F-08 (Low)** — mark fields not covered by invariants.
- **F-09 (Low)** — `settle_option.data.cashCents` is lifetime cash, not the delta.

## Status

- Evidence class: `source-verified` only (no runtime probe); economics **unevidenced**.
- Outcome: **partially functional** — technical loop wires through and reconciles in the ledger;
  reported NAV is wrong (F-01) and profitability is not established.
