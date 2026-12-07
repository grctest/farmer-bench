# Stage 1 — Orientation

Persona question: before a deadline, can the agent see filing requirements, due days, filed records, PPE stock, hazard factor, wages payable, payroll deadline and injury notices?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `get_labour_compliance_status` (`compliance.ts:927`), `get_safety_status` (`observe.ts:1447`), `get_upcoming_obligations` (`finance.ts:947`), `get_observation` (`observe.ts:315`) |
| Reachable | Pass | read-only |
| Executed | Pass (source-verified) | handlers read pinned state |
| Effective | Pass | status returns requirements, filings, ppe allocation, hazard factor, liability previews (`compliance.ts:933-954`) |
| Observable/recoverable | Pass | `LABOUR_FILING_OVERDUE`/`LABOUR_FILING_UNFILED` notices carry the enabling tool |
| Settled/durable | N/A (read-only) | no mutation |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** the four read tools.
- **Registration/availability:** `get_labour_compliance_status` phase `*`; others as registered.
- **Handler:** status reads.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `extendedSystems.labourCompliance` (filings, ppe, obligations), `labour.wagesPayableCents`, `payrollOverdueDays`.
- **Observation/alert:** notices from `advanceLabourComplianceNight`/`payrollPenaltyNight`; safety status.
- **Ledger/NAV:** none.
- **Source symbols:** `LABOUR_FILING_REQUIREMENTS`, `ppeStatus`, `ppeHazardFactor`, `labourFilingAnnualLiabilityCents`.
- **Evidence class:** source-verified.

## Notes

`get_labour_compliance_status` publishes `liabilityPreviews` computed from the current day for every requirement (`compliance.ts:942-953`); this is a preview, not a record of charges. Filed-on-time records still show a preview based on today's day, so the agent should read `filings` for actual status.
