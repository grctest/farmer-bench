# Night auto-settlement

## Scope

Advance to Night and trace `src/farmbench/engine/financial-lifecycle.ts` auto-settlement of the same record.

## Implementation traced

The Night composer `src/farmbench/engine/finance-system.ts#createFinanceSystem` runs two passes that can auto-settle ecosystem credits:

1. `financialLifecyclesNight` (`src/farmbench/engine/finance/lifecycle-night.ts:30`) → `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:63`). The ecosystem block begins at `financial-lifecycle.ts:244`.
2. Later in the Night, `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:167`) calls `sweepComplianceFilings` (`src/farmbench/engine/compliance.ts:341`), which calls `expireEcosystemRecordsForState` (`src/farmbench/engine/ecosystem-markets.ts:973`).

Both passes act only on records where `ecosystemRecordExpired(record, clock.yearIndex, clock.day)` is true. Each then:

- skips the record when `ecosystemCreditsSettled(record)` is true,
- computes payment via `ecosystemSettlementCents` (program-aware in `financial-lifecycle`, quote-aware in `expireEcosystemRecordsForState`),
- re-checks CRP conflict and `hasLedgerOnceKey(ledger, ecosystemSettlementOnceKey(record))`,
- posts `cash` debit / `other_income` credit with the same once key,
- emits `ECOSYSTEM_CREDITS_SETTLED` with stable id `NOTICE-ECOSYSTEM-SETTLED-<recordId>`,
- writes `ecosystemSettlementMarker(record, clock)` and marks the record `expired`.

The two passes are therefore independent but share the same marker, once key and notice id. Reaching the second pass after the first must be a no-op.

## Probe result (forced expiry)

The public enrollment path cannot create an in-season expiry, so the probe forced only the record's `endsYearIndex`/`endsDay` to the current clock on dispatcher-produced state.

| Order | Result |
|---|---|
| Auto first | `expireEcosystemRecordsForState` posted `Auto-settle ecosystem credits ECO-0-2-1` for `1,166,400` (`cash` + `other_income`), set `note: 'credits settled'`, `settledYearIndex: 0`, `settledDay: 2`, status `expired`, emitted `NOTICE-ECOSYSTEM-SETTLED-ECO-0-2-1`. The subsequent `advanceFinancialLifecycles` pass added nothing. |
| Auto first, then explicit tool | Explicit `settle_ecosystem_credits` returned `NOT_VERIFIED` because the Night had already expired the record. No second payment. |
| Explicit first, then both Night passes | Additional cash Δ `0`; one settlement posting total; marker and `expired` status preserved; ledger balanced. |

## What works

- The Night auto-settlement logic is genuinely at-most-once when triggered; the marker blocks the second pass and the once key blocks any re-post.
- The auto path prices from the quote fixed at verification when the program is not supplied, and from the program price when it is.
- The notice id is stable, so the two passes cannot emit duplicate notices.

## What is broken or missing

- **In-season unreachability (high):** every public enrollment sets `endsYearIndex = startedYearIndex + contractYears` and `contractYears >= 1` (`src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord`; `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`). `ecosystemRecordExpired` therefore never returns true in crop year 0. No public tool can move the end date or expire a record early. Within the documented 365-day season the Night auto-settlement path is dead code.
- The documentation claim in `lat.md/marketing-channels.md#Ecosystem markets` that shortening to one year makes “settlement reachable in a season” is incorrect for the 365-day horizon: a one-year contract still ends on the same day of the next crop year.
- If an agent never calls the explicit tool, the verified credits remain in NAV (via `ecosystemCreditsNavCents`) for the entire season and are never converted to cash.

## Fix

- Decide the in-season rule and implement it consistently. Two viable options:
  1. Make `ecosystemEnrollmentRecordForSeason` set the contract end to the end of the current crop year (day 365) so `ecosystemRecordExpired` fires on the final Night, or add a `settlementDay` field to the record and accept it in `ecosystemRecordExpired`.
  2. Add a public `mature_ecosystem_record`/`settle` path that transitions a verified record to its post-contract state on an explicit agent action, and keep the docs as “matures at contract end”.
- Update `lat.md/marketing-channels.md#Ecosystem markets` and the tool descriptions to match.

## Status

- Evidence class: `source-verified` + `runtime-probed` (forced-expiry guard)
- Outcome: **guard passes; in-season trigger is missing**
