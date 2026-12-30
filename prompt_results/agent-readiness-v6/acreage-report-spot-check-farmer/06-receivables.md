# 06 — Receivables

## Scope

Distinguish FSA cash-at-payment settlement from extended-program receivables. Trace `fsaReceivableValuation`, `fsaNetPaymentCents`, scheduled grant receivables, `grantReceiptsNight`, haircuts, due-year/day rollover, and NAV treatment; verify that a published haircut is applied to a real pending balance rather than only quoted.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| FSA settlement basis | day-215 `postFsaArcPlc` posts `cash` debit / `gov_payments` credit for the net amount; **no receivable is booked** | `src/farmbench/engine/programs.ts#postFsaArcPlc` (line 1695–1745) | `source-verified` |
| Sequestration | `fsaNetPaymentCents(gross)` = gross − round(gross × 5.7%) | `src/farmbench/engine/calibrated-finance.ts:322–330` | `source-verified` |
| Once-only | persisted `fsa_paid:<year>:<crop>` marker **and** ledger once-key `fsa-arc-plc-payment:<year>:<crop>` | engine `programs.ts:1537`, `1722` | `source-verified` |
| Night caller | `settlementSweepsNight` chains `postFsaArcPlc` | `src/farmbench/engine/finance/lending-night.ts:176` | `source-verified` |
| Receivable valuation | `fsaReceivableValuation(payment, currentYear, currentDay, paymentYear)`: 10% haircut while `currentDay < 215`, 0 after, `navCents = payment - haircut` (or 0 when due) | `src/farmbench/engine/programs.ts:456–490` | `source-verified` |
| Haircut timing | only `get_fsa_payment` reads `fsaReceivableValuation`; settlement calls it on day 215 where `due = true` → `haircutCents: 0`; NAV never reads it | `finance.ts:1937–1987`; `programs.ts:1697–1706` | `source-verified` |
| `get_fsa_payment` year (F-11) | ARC/PLC branch ignores caller `yearIndex`; the readout derives `yearIndex` from `fsaProgramYearIndexFor(clock)` | `finance.ts:1940–1988` | `source-verified` |
| Published haircut consumer (F-15) | `receivables` NAV bucket is `par` in both holding and forced bases (`FORCED_LIQUIDATION_HAIRCUTS.receivables = 1`); the 10% FSA haircut has no settlement or NAV consumer | `src/farmbench/engine/scoring.ts:1159–1210` | `source-verified` |
| Extended-program receivables | `apply_grant` approval posts `receivables` debit / `gov_payments` credit and appends a `scheduled` `grant_payment` item | registry `programs.ts:730–760` | `source-verified` |
| Due-day rollover | `dueDay = ((dueDayRaw - 1) % 365) + 1`, `dueYearIndex = year + floor((dueDayRaw - 1) / 365)` | registry `programs.ts:690–700` | `source-verified` |
| Receipt settlement | `grantReceiptsNight` settles `grant_payment` rows due today, `cash` debit / `receivables` credit, once-key `settlement:grant:<id>:<year>`, removes the row | `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` (line 290–356) | `source-verified` |
| Night caller | `finance-system.ts` runs `grantReceiptsNight` before `crpRentalNight` | `src/farmbench/engine/finance-system.ts:172` | `source-verified` |
| Ledger balance | all postings route through `postLedgerEntry`/`postOnceKeyedLedgerEntry` and cash is recomputed from the ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | `source-verified` |
| Observation | `get_fsa_payment` returns `receivableValuation` and `payable:false`; FSA payment/withhold notices in observation | `finance.ts:1979–1984`; `programs.ts:1728–1745` | `source-verified` |

## Verdict for this stage

**Partially functional.** Cash-at-payment FSA settlement is correct, once-only, balanced, and sequenced in Night. Extended-program receivables are created at approval, rolled over by year, and settled by `grantReceiptsNight`.

Defects:
- **F-15 (Low):** the 10% FSA "receivable haircut" is quoted in `get_fsa_payment` (`receivableValuation`) but there is no FSA receivable balance and no consumer: NAV prices receivables at par. It is advisory labelling, not a settlement/NAV mechanism. If a haircut is meant to price a pending FSA balance, it never reaches scoring.
- **F-11 (Low):** the ARC/PLC readout ignores the caller's requested year and always describes the clock's program year, so an agent cannot inspect next-year or prior-year FSA receivable valuations through `get_fsa_payment`.

## Trace notes

- `postFsaArcPlc` computes `valuation` on day 215 (due), so the notice always prints `haircut 0c`; the haircut is only observable in pre-payment previews.
- `grantReceiptsNight` matches an exact `dueDay === clock.day` (and matches `dueYearIndex`); this relies on the engine running every day's Night tick rather than skipping days. Multi-day sleeps in the dispatcher still tick every day (source: `clampSleepToHorizon` / daily advance), so no payable is skipped in a normal run.
- Evidence class: `source-verified`; runtime path not re-probed.

