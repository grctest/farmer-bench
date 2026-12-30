# Stage 4 — Two settlement paths

## Scope

Compare the manual sale tool (`settle_ecosystem_credits`) with the Night
auto-settlement in `src/farmbench/engine/financial-lifecycle.ts`: is a credit
paid twice or not at all?

## What works

Two automatic sweep implementations exist and both are wired to the standard
night tick:

- `expireEcosystemRecordsForState` (`ecosystem-markets.ts:973`), called from
  `sweepComplianceFilings` (`compliance.ts:346`) inside
  `settlementSweepsNight` (`finance/lending-night.ts:167`).
- `advanceFinancialLifecycles` (`financial-lifecycle.ts:246-326`), called from
  `financialLifecyclesNight` (`finance/lifecycle-night.ts:35`).

Both paths:

- settle only records that were `verified` and have reached their contract end;
- use the same `ecosystemSettlementOnceKey(record)` once-key on the ledger;
- check `ecosystemCreditsSettled(record)` (typed `settledYearIndex`/`settledDay`
  plus note marker) before posting;
- post the same `cash` debit / `other_income` credit and stamp the same
  settlement marker and `ECOSYSTEM_CREDITS_SETTLED` notice.

## Double-payment analysis

- Manual-then-auto: the manual tool writes the marker and the once-key. An
  auto sweep sees `ecosystemCreditsSettled(record) === true` and only expires
  the record. Probe: after manual settle, the ecosystem ledger postings contain
  exactly one settlement row (`onceKey ecosystem:ECO-0-1-2:F-001:0`), and a
  repeat manual settle returns `ALREADY_SETTLED`.
- Auto-then-retry: the auto settlement writes the same once-key, so a second
  night tick or the other sweep cannot post again. Probe: after the auto
  settlement, an extra night tick kept `ecosystemPostingsBefore = 6` and
  `ecosystemPostingsAfter = 6`.
- No-payment case: because both paths are gated on expiry, a record that never
  reaches its contract end is **never auto-paid** — see
  [stage-6-expiry.md](stage-6-expiry.md). In the probe, a verified season
  record was still unsettled at the last tick of the 365-day season and its
  value was carried only in NAV.

## Duplication risk

The two implementations duplicate the settle/expire logic and price it
differently if the catalog changes: `expireEcosystemRecordsForState` uses the
verification-time `settlementQuoteCents`, while `advanceFinancialLifecycles`
recomputes from `options.ecosystemPrograms` (and, if `ecosystemPrograms` is
not passed, expires the record without paying anything because `program` is
`undefined`). The standard catalog path does pass `ecosystemPrograms`
(`systems.ts#catalogSystemOptions`), so the probe settles once.

## Evidence

- `lat.md/marketing-channels.md#Ecosystem markets`
- `src/farmbench/engine/financial-lifecycle.ts:246-326`
- `src/farmbench/engine/ecosystem-markets.ts:945-1070`
- `src/farmbench/engine/compliance.ts:341-346`
- `src/farmbench/engine/finance/lending-night.ts:167`
- `src/farmbench/engine/systems.ts:121` (catalog passes `ecosystemPrograms`)
- `runtime-probed`: `SETTLE_AGAIN`, `ECOSYSTEM_LEDGER_POSTINGS_BEFORE_AUTO`, `AFTER_EXTRA_NIGHT`

## How to fix

- Keep one settlement authority (e.g. `expireEcosystemRecordsForState`) and
  have `advanceFinancialLifecycles` delegate to it, or at minimum make both
  read the persisted `settlementQuoteCents` so the paid amount cannot diverge.
- Make the expiry date reachable within a season (see stage 6) so the auto path
  actually fires.
