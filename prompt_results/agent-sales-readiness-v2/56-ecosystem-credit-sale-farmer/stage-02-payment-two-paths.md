# Stage 3-4: Payment and two paths

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Payment (manual) | `settle_ecosystem_credits` | `advanced-systems.ts:1787-1868`, order 125, phase `*` | tool handler | sets `note: 'credits settled'` | none | record note | `NOT_VERIFIED`, `ALREADY_SETTLED`, `NOTHING_TO_SETTLE` | posts `cash`/`other_income` | `tools/registry/advanced-systems.ts:1787-1868` | source-verified |
| Auto path A | Night compliance sweep | `compliance.ts:321` | `expireEcosystemRecordsForState` | expires and settles from `settlementQuoteCents` | yes | note + `settledYearIndex/Day` | `ECOSYSTEM_CREDITS_SETTLED` / `ECOSYSTEM_RECORD_EXPIRED` | posts `cash`/`other_income` | `engine/ecosystem-markets.ts:666-758` | source-verified |
| Auto path B | financial lifecycle | `financial-lifecycle.ts:242-325` | expiry settle | expires and settles from recomputed program price | yes | `status: expired`, note | `ECOSYSTEM_CREDITS_SETTLED` | posts `cash`/`other_income` | `engine/financial-lifecycle.ts:242-325` | source-verified |

## Trace

- Manual payment is real and idempotent: it requires a verified record, refuses a record whose note is already `credits settled`, derives payment from `ecosystemCreditPaymentCents(program, creditsIssued)` and posts cash (`tools/registry/advanced-systems.ts:1804-1864`).
- Two automatic paths exist. Path A (`expireEcosystemRecordsForState`) settles from the record's `settlementQuoteCents` fixed at verification, and stamps note + settled year/day (`engine/ecosystem-markets.ts:690-727`). Path B (`financial-lifecycle`) recomputes `ecosystemCreditPaymentCents` from the program and sets only the note (`engine/financial-lifecycle.ts:248-294`).
- No double payment was found: every path checks `note === 'credits settled'` (or the settled stamps) before posting (`engine/ecosystem-markets.ts:683-695`; `engine/financial-lifecycle.ts:249-252`; `tools/registry/advanced-systems.ts:1807-1809`). The two auto paths can disagree on *amount* (quote vs recomputed price) but not pay twice.
- Path B only settles when `options.ecosystemPrograms` is supplied; path A settles from the persisted quote regardless (`engine/financial-lifecycle.ts:242-256`; `engine/ecosystem-markets.ts:690-695`).
