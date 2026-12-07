# Stage 6 — Scope limits

Persona question: does the full-working-age assumption disable child-labour duties without hiding minimum-wage or guest-worker obligations, and can no caller invent age-gated exemptions?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `LABOUR_FILING_IDS` and tool description |
| Reachable | Pass | n/a |
| Executed | Pass (source-verified) | filing id validator |
| Effective | Pass (source-verified) | only three recognized ids; no age input exists |
| Observable/recoverable | Pass | `VALIDATION_ERROR` for unknown id |
| Settled/durable | N/A | no state |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `file_labour_compliance` (`compliance.ts:866`); `LABOUR_FILING_IDS` (`labour-compliance.ts:20-24`).
- **Registration/availability:** one entry.
- **Handler/engine:** `isLabourFilingId` (`:127`) rejects anything outside the three ids; no caller field for worker age exists in the schema.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** none for age.
- **Observation/alert:** description states everyone is assumed of full working age (`compliance.ts:871`); the comment at `labour-compliance.ts:14-19` says the same.
- **Ledger/NAV:** none.
- **Source symbols:** `LABOUR_FILING_IDS`, `isLabourFilingId`.
- **Evidence class:** source-verified.

## Notes

Minimum-wage and guest-worker obligations remain in `LABOUR_FILING_IDS`; there is no child-labour id and no age-gated exemption input for a caller to forge. This stage is fully functional at the source level.
