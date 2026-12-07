# Stage 5 — Permanence and expiry

Do credits actually get clawed back and expired, with live callers? `ecosystemPermanenceClawback`, `expireEcosystemRecords`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | clawback via cancellation tool; expiry automatic |
| Reachable | Yes | Night sweep and cancellation |
| Executed | Yes | `expireEcosystemRecordsForState` at `compliance.ts:321` |
| Effective | Yes | status → expired, credits settled |
| Observable | Yes | `ECOSYSTEM_RECORD_EXPIRED` notice |
| Settled | Yes | payment posted at expiry |
| Repeatable | Yes | settled year/day dedupe |

## Trace

- Expiry: `expireEcosystemRecordsForState` (`src/farmbench/engine/ecosystem-markets.ts:666`) is called from the Night compliance sweep (`src/farmbench/engine/compliance.ts:321`). It expires records past term and settles verified credits from the recorded quote (`:673`, `:689`).
- Clawback: `ecosystemPermanenceClawback` (`:784`) is called by `cancelEcosystemEnrollmentRecord` (`:601`), reached from the programs tool at `src/farmbench/tools/registry/programs.ts:1212`, and by `ecosystemPendingClawbackCents` for projection (`:836`, tool at `advanced-systems.ts:276`).
- Settlement guard: typed `settledYearIndex`/`settledDay` fields (`:28`), checked in the expiry map.
- Source symbols: `src/farmbench/engine/ecosystem-markets.ts:601`, `:666`, `:784`; `src/farmbench/engine/compliance.ts:321`; `src/farmbench/tools/registry/programs.ts:1212`.
- Evidence class: source-verified.

## Notes

Both helpers have live callers, so the clawback/expiry loop is not paper-only. Clawback only triggers when a verified record declares `permanenceYears` and `yearsHeld` is below it (`:793`); a record without that field yields zero clawback even on cancellation. The one-year short option (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`) can therefore settle without ever facing a permanence breach (Low, FB55-L2).

The settlement once-guard is typed (`settledYearIndex`/`settledDay`), not a free-text note marker; the prompt-note claim of a note-marker settlement key is not confirmed in current code.
