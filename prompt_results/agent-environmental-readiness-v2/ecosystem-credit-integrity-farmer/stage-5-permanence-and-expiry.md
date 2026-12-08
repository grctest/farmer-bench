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

Both helpers have live callers, so the clawback/expiry loop is not paper-only. Clawback only triggers when `yearsHeld` is below the record's `permanenceYears` (`:793`); enrollment stamps that field as `min(catalog permanence, contractYears)` (`:188`), so the one-year short option (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`) carries `permanenceYears = 1` and term-end expiry pays it without any permanence check (Low, FB55-L2; corrected in the enhancement pass).

The expiry auto-settlement once-guard is typed (`settledYearIndex`/`settledDay`, `:725-727`), but the manual `settle_ecosystem_credits` path marks settlement only with the free-text `note: 'credits settled'` (`src/farmbench/tools/registry/advanced-systems.ts:1807`, `:1845`), which `ecosystemCreditsSettled` and `financial-lifecycle.ts:249` also read (NEW-02, Low).
