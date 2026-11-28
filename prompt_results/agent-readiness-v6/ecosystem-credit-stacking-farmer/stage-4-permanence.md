# Stage 4 — Permanence

**Verdict:** Fully functional. Later reversals debit a clawback and unsettled verified value is booked into NAV once.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Clawback math | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback:586`, called at `:421` and `:644` | source-verified | pass |
| Pending clawback | `ecosystem-markets.ts#ecosystemPendingClawbackCents:638` | source-verified | pass |
| NAV once | `ecosystem-markets.ts#ecosystemNavCents:574`, `#ecosystemCreditsNavCents:391` (excludes `note:'credits settled'`) | source-verified | pass |
| Expiry | `ecosystem-markets.ts#expireEcosystemRecordsForState:477` | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** cancel/verify/settle tools call the engine clawback and expiry helpers; no shadow.
- **Effective:** a reversal debits a bounded clawback; a settled record leaves the off-balance-sheet NAV bucket; unsettled verified value books once.
- **Observable/recoverable:** clawback amount and status are disclosed in record data; cancellation is non-destructive apart from the priced clawback.
- **Settled/durable:** records and notes persist; invariants bound advanced-systems state (`assertAdvancedSystemsState:212`).
- **Repeatable/economical:** repeat cycles work; no double NAV credit found.
- No finding in this stage.
