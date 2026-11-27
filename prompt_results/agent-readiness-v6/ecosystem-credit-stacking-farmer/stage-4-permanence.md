# Stage 4 — Permanence

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `cancel_ecosystem_enrollment` one registry entry in `programsToolEntries` (source-verified) |
| Reachable | Pass | Requires a verified record and catalog program (source-verified) |
| Executed | Pass | Handler posts the clawback as a real fine from cash (`registry/programs.ts:908-995`) (source-verified) |
| Effective | Pass | `ecosystemPermanenceClawback` returns `paid * 2` for a permanence breach before `permanenceYears`, or `round(paid * reversalPct/100)` for a reversal, and sets `status: 'cancelled'` (source-verified) |
| Observable/recoverable | Pass | `ecosystemPendingClawbackCents` is shown by `get_ecosystem_markets` (`advanced-systems.ts:254`) (source-verified) |
| Settled/durable | Pass | Cancelled records get `creditsIssued: 0` and drop out of the NAV bucket (source-verified) |
| Repeatable/economical | Pass | `ecosystemYearsHeld` recomputes from `startedYearIndex`/`startedDay`, so a later-year reversal is bounded (source-verified) |

## Trace

`ecosystemPermanenceClawback` (`engine/ecosystem-markets.ts:586`) rejects non-verified records with a zero clawback, charges double the paid amount for an early exit inside `permanenceYears`, and charges the stated reversal percentage otherwise; `cancelEcosystemEnrollmentRecord` (`:411`) zeroes `creditsIssued` and marks the record cancelled. `expireEcosystemRecordsForState` (`:477`) runs from `compliance.ts#sweepComplianceFilings` (`:250`), so contract-end expiry has a live Night-side caller. The one-year `enroll_ecosystem_market_season` path sets `permanenceYears` from the catalog (5/3/5), so an early cancellation inside the 365-day run triggers the double clawback — disclosed, not hidden. No runtime probe was run.
