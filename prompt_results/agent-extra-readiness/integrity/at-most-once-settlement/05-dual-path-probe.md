# Stage 5 — Dual-path probe

## Contract

Both paths on one verified record must produce exactly one credit.

## Implementation and live-caller chain

Seed-1 probe with a synthetic expired verified record and real catalog program `eco-carbon-cover`: first `expireEcosystemRecordsForState` sweep → 1 posting, +123456¢ cash, marker set; second sweep → 0 postings, 0 cash. `advanceFinancialLifecycles` on a fresh copy → 1 posting, record settled.

## Evidence

- **runtime-probed:** see [probe-log.md](probe-log.md).

## Verdict

**Works.** No double credit observed.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
