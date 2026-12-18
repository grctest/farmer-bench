# Stage 4 — Record-completion guard

Question: does the `ecosystemSettlementMarker` completion marker (typed fields plus note) truly block a second payment when both settlement paths touch one verified record?

## The marker and its readers

Writer: `ecosystemSettlementMarker` (`src/farmbench/engine/ecosystem-markets.ts`, lines 434–444):

```ts
{ ...record, note: 'credits settled', settledYearIndex: clock.yearIndex, settledDay: clock.day }
```

Reader: `ecosystemCreditsSettled` (lines 400–408) returns true when the typed pair is present **or** the note equals `'credits settled'`.

Guard call sites (all before any posting):

| Caller | Guard | Location |
|---|---|---|
| Explicit tool | `ecosystemCreditsSettled(record)` → `ALREADY_SETTLED` | `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` |
| Lifecycle Night pass | `ecosystemCreditsSettled(record)` → expire only | `src/farmbench/engine/financial-lifecycle.ts`, line 253 |
| Compliance-sweep Night pass | `ecosystemCreditsSettled(record)` → skip | `src/farmbench/engine/ecosystem-markets.ts`, line 852 |
| Verification | ledger once key (not the marker) → `FIELD_YEAR_SETTLED` | `src/farmbench/engine/ecosystem-markets.ts`, lines 704–715 |
| NAV | marker and once key | `ecosystemCreditsNavCents`, lines 747–766 |

Marker write sites: explicit tool (`advanced-systems.ts`, line 2373), lifecycle (`financial-lifecycle.ts`, line 292), compliance sweep (`ecosystem-markets.ts`, line 897).

State validation: `assertEcosystemRecord` (`src/farmbench/engine/state/invariants-advanced-systems.ts`, lines 1082–1088) enforces that `settledYearIndex` and `settledDay` are either both present or both absent, are a valid date, and are not before `startedYearIndex`.

## What works

- Every path that posts cash writes the marker in the same state update, and every path checks the marker before posting. There is no early return between a cash post and its marker write.
- The marker is a second, independent guard on top of the ledger once key: even if `settlementQuoteCents` or the programme price were 0 on one path, the marker stops the other.
- The explicit tool's retry is user-visible (`ALREADY_SETTLED`), and the ledger itself refuses a duplicate once key.

## Holes

- **F-07 (Low): note-only legacy records are stuck.** A record carrying `note: 'credits settled'` without the typed pair is treated as settled by every guard, even if no ledger posting exists. It can never be paid, and the reverse asymmetry exists in scoring: `defaultEcosystemCreditsCents` (`src/farmbench/engine/scoring.ts`, lines 279–300) checks only the note, so a typed-only marker (no note) would be counted as unsettled NAV while the settlement guard considers it settled.
- **F-04 (Low): the lifecycle pass can write the marker without a posting.** It does not pre-check the once key; `postLedgerEntry` silently returns the ledger when the key exists (`src/farmbench/engine/ledger.ts`, lines 169–174), but the pass still marks the record settled and announces it.
- **F-05 (Medium): the marker is not projected into the observation.** Neither `get_ecosystem_markets`' consumers nor the sales slice exposes `settled`; an agent sees `status: 'verified'` with no settled flag.
- **F-08 (Low): the marker is permanent across verification years.** Re-verifying a multi-year record in a later year preserves the marker (all verify paths spread the input record), so a second verified year can never settle. That is at-most-once, but it is also at-most-one-ever.

## Sequence analysis for the dual-path question

Assume a record reaches expiry with no marker:

1. Lifecycle pass pays with once key `ecosystem:<field>:<year>`, writes the marker, sets `expired`.
2. Compliance sweep sees no newly expired verified record; does nothing.
3. A later explicit call sees `expired` → `NOT_VERIFIED` (status checked before marker).

Assume the explicit tool runs first:

1. It pays and writes the marker, status stays `verified`.
2. Lifecycle pass at expiry sees the marker → expires only, no payment.
3. Compliance sweep sees nothing newly expired.

Assume a pre-existing once key without marker:

1. Lifecycle pass calls `postLedgerEntry`, which no-ops, then writes the marker and a false settlement notice.
2. No cash is credited.

No ordering yields two cash postings.

## How to fix

- Add a shared `settled` projection and use it in observation, NAV and opportunity discovery.
- Pre-check the once key in the lifecycle pass and skip marker/notice when it exists.
- Migrate note-only records by reconciling against the ledger once key (or treat note-only as unsettled when no key exists).
- Include the record id or a per-verification sequence in the once key if multi-year contracts are meant to settle annually; otherwise document the one-payment-per-record rule.
