# Stage 5 - Clawback and NAV (`eco-carbon-cover`)

Whether a permanence clawback debits a later reversal, whether the credit value
lands in NAV once, and whether the verification deadline is visible. Evidence
setup: seed 42, ruleset `standard`, opening scenario "standard diversified
farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Cancel tool | `cancel_ecosystem_enrollment` (`programs`, phase `M/A/E`) | `registry/programs.ts:1688-1814` | source-verified |
| Clawback rules | not verified -> 0; `yearsHeld < permanenceYears` -> 2x paid; else `reversalPct` share | `ecosystem-markets.ts#ecosystemPermanenceClawback` (`:785-824`) | source-verified |
| Years held | day-adjusted whole years | `ecosystem-markets.ts#ecosystemYearsHeld` (`:834-841`) | source-verified |
| Clawback ledger | debit `fines`; credit `cash` (paid part) and `accounts_payable` (unpaid part) | `registry/programs.ts:1740-1783` | source-verified |
| Standing hit | `recordProcessorStanding(-max(1,min(25,clawback/10_000)))` | `registry/programs.ts:1784-1792` | source-verified |
| Pending-clawback preview | shown per record and as a total | `advanced-systems.ts:305-312`; `ecosystem-markets.ts#ecosystemPendingClawbackCents` (`:844-855`) | source-verified |
| NAV bucket | verified, unsettled credits at `payment - fee` | `ecosystem-markets.ts#ecosystemCreditsNavCents` (`:582-599`) | source-verified |
| NAV inclusion | holding basis 1.0, forced-liquidation 0.5 | `scoring.ts:941-942`, `:1023`, `:1101` | source-verified |
| NAV alias reconciliation | asserts `ecosystemCredits === ecosystemCreditsNavCents` | `scoring.ts#reconcileNavBreakdown` (`:1453-1477`) | source-verified |
| Deadline visibility | record `endsYearIndex` / `endsDay` are returned | `advanced-systems.ts:294-312` (record spread) | source-verified |
| Clawback netted in NAV | no | `scoring.ts:941-942`; `ecosystem-markets.ts:582-599` | source-verified |

## Trace

Cancelling a verified record runs `cancelEcosystemEnrollmentRecord`, which
applies `ecosystemPermanenceClawback`. Inside the permanence window the
clawback is twice the credit payment and the record becomes `cancelled`; past
the window it is the caller's `reversalPct` share (0 by default, leaving the
record verified). The handler posts the amount through the real ledger -
cash down to available cash, the remainder as a payable - and records a
reputation hit, so the "debit" is not a label.

NAV counts verified, unsettled credits at their net value. Because settlement
removes the bucket and adds cash, the credit lands in NAV exactly once across
verification and settlement; the reconciliation helper explicitly asserts the
two alias fields agree so a future consumer cannot double count.

Two valuation notes (EC-08): `ecosystemNavCents` subtracts the registry fee,
which was already expensed in cash at enrollment, so interim NAV understates by
the fee (it is recovered at settlement); and `pendingClawbackCents` is reported
beside NAV rather than netted, so a record in permanence breach shows positive
NAV plus a separate clawback figure. The verification deadline (`endsYearIndex`
/ `endsDay`) is visible in `get_ecosystem_markets`.

## Gate classification

- **Executed: pass** - real clawback ledger posting and reputation update.
- **Effective: pass with notes** - clawback rules are state-derived; the
  reversal share is caller-controlled past the permanence window.
- **Settled and durable: pass** - NAV bucket and settlement dedupe survive ticks.
- **Observable: pass** - NAV, pending clawback and term end are all reported.
