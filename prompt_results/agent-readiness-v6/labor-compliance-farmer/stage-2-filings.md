# Stage 2 — Filings

Persona question: does `file_labour_compliance` enforce annual uniqueness, price due-day lateness immediately, cap the penalty, mint stable record ids, and reject non-destructively?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `file_labour_compliance` (`compliance.ts:866`) |
| Reachable | Pass | valid filing id; record cap |
| Executed | Pass (source-verified) | handler calls `fileLabourFiling` (`compliance.ts:878`) |
| Effective | Pass (source-verified) | lateness priced from `clock.day - dueDay`, capped |
| Observable/recoverable | Pass | `ALREADY_FILED`, `RECORD_CAP_EXCEEDED`, `UNKNOWN_PROGRAM`, `VALIDATION_ERROR` return the original state |
| Settled/durable | Pass (source-verified) | balanced `fines`/`cash` posting; record persisted |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `file_labour_compliance` accepts `filingId`/`filing_id`; aliases via `stringArgAny`.
- **Registration/availability:** one entry, domain `compliance`, phase `M/A/E`.
- **Handler:** validates `isLabourFilingId` (`compliance.ts:875`) then `fileLabourFiling` (`labour-compliance.ts:252`).
- **Engine mutation:** annual uniqueness `filings.some(id && yearIndex)` (`:278-285`); lateDays `max(0, day - dueDay)` (`:286`); penalty `compliancePenaltyCents(lateDays, daily, cap)` net of `priorChargedCents` (`:293-298`); record id `LABOURFILING-<year>-<filingId>` (`:326`).
- **Scheduler/Night caller:** follow-ups are stage 3.
- **Persisted state/invariants:** `MAX_LABOUR_FILINGS` (30); `penalizedYears` starts empty (`:332`).
- **Observation/alert:** result returns `penaltyCents`, `followUpCents`, `annualLiabilityCents`.
- **Ledger/NAV:** `fines` debit / `cash` credit (`:313-323`); `finance.cashCents` refreshed from the ledger (`:345`).
- **Source symbols:** `fileLabourFiling`, `LABOUR_FILING_REQUIREMENTS`, `compliancePenaltyCents`.
- **Evidence class:** source-verified.

## Notes

No caller-supplied filed day or penalty is accepted; the clock is authoritative. Rejections return `state` unchanged.
