# Stage 5 — Dual-path probe

Question: hit both paths on one verified record and count cash credits and ledger postings. Does the second path pay again?

## Probe design (as requested)

1. Enroll a verified ecosystem record with a one-season term.
2. Call `settle_ecosystem_credits` and capture `paymentCents` and the new ledger postings.
3. Advance to Night and let `advanceFinancialLifecycles` / `expireEcosystemRecordsForState` touch the same record.
4. Count `cash` debit postings and `other_income` credit postings and look for duplicate `credits settled` postings.

## Why the probe cannot run in a 365-day season (F-01, High)

The Night passes only consider a record that satisfies `ecosystemRecordExpired` (`src/farmbench/engine/ecosystem-markets.ts`, lines 791–803). Enrollment computes `ends = addYears(startYear, startDay, contractYears)` with `contractYears >= 1` (same file, lines 203–206, 1021–1028), so a one-season record started on year 0 day D ends on year 1 day D. The benchmark season is year 0, days 1–365 (`src/farmbench/engine/clock.ts#initialClock`; `src/farmbench/runner/scripted-day-loop.ts`, line 696; default `days: 365` in `src/farmbench/runner/personas.ts`, line 761). The record is never expired in-season, so the Night pass returns at line 249 before touching it, and the compliance sweep has no newly expired record.

The only in-season settlement is the explicit tool. A committed-artifact version of that half of the probe exists: `energy_biogas_ecosystem_credits` (`src/farmbench/runner/scripted.ts`, lines 883–903) settles `ECO-P7-CREDIT` with `settle_ecosystem_credits` under seed `'1'` and then checks the ledger balanced and the target cash flow (`runSalesMechanicScenario`, lines 936–988). It does not advance days to Night.

Per the operator brief, no runtime probe was executed; the evidence below is the static caller chain and the arithmetic above.

## Static sequence analysis in a longer (`--days > 365`) run

| Order | First writer | Second writer's state | Second writer's action | Cash credited twice? |
|---|---|---|---|---|
| Explicit → Night | `settle_ecosystem_credits` posts + marker | `verified`, marker present, expired | Lifecycle: expire only. Sweep: nothing newly expired. | No |
| Night → Explicit | Lifecycle posts + marker, sets `expired` | `expired`, marker present | Explicit: `NOT_VERIFIED` (status checked first) | No |
| Night (no programme) → Sweep | Lifecycle expires unpaid | `expired`, no marker | Sweep: record no longer newly expired/verified → no payment | No (credit lost) |
| Sweep → Explicit | Sweep posts + marker, sets `expired` | `expired`, marker present | Explicit: `NOT_VERIFIED` | No |

The decisive guard is the shared once key `ecosystemSettlementOnceKey(record)` (`src/farmbench/engine/ecosystem-markets.ts`, lines 457–472), used by all three writers, plus `postLedgerEntry`'s duplicate-key short-circuit (`src/farmbench/engine/ledger.ts`, lines 169–174) and the marker check.

## What works

- No static ordering double-credits the same field-year.
- Retry through the explicit tool is explicit (`ALREADY_SETTLED`), and the ledger cannot contain two postings with the same once key (`assertLedgerBalanced` rejects duplicates, `src/farmbench/engine/ledger.ts`, lines 470–479).

## What is broken or missing

- **F-01 (High):** the two-path case is unreachable in the scored season, so the guarantee is only proven by code reading, never by a season or even a Night tick.
- **F-04 (Low):** the lifecycle pass can mark a record settled without a posting when the once key already exists.
- **F-11 (Low):** after Night settlement the explicit tool reports `NOT_VERIFIED`, not the idempotency result.
- No committed regression exercises both paths on one record; the scripted scenario exercises only the explicit tool.

## How to fix

- Make one-season records expire inside the season (see Stage 3), then add a seeded scenario that settles explicitly on day X and advances to the expiry Night, asserting exactly one `cash`/`other_income` pair and one once key in the ledger.
- Until then, either stop advertising the Night path as in-season or have the day-365 Night settle all verified records explicitly.
