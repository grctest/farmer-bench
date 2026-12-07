# Stage 3 - Service fees

Vet, nutritionist and contractor fees should fall with standing through the documented multiplier.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `manage_consultation` request/status, vet procedures and contractor quote tools are registered. | source-verified |
| Reachable | Pass | Paid consultation and contractor capacity require only cash/records. | source-verified |
| Executed | Partial | `requestConsultation` prices the fee at `src/farmbench/engine/consultation.ts:400-411`. | source-verified |
| Effective | **Fail (partial)** | Only `specialistId === 'vet'` receives `reputationServiceFeeMultiplier`; nutritionist and agronomist standing is published at `consultation.ts:1540-1566` but never reduces cash. Contractor standing drives capacity, not the fee (`src/farmbench/engine/custom-job-market.ts:157-165`). | source-verified |
| Observable/recoverable | Pass | Status publishes vet, crop-consultant and nutritionist standing (`src/farmbench/tools/registry/consultation.ts:211-213`). | source-verified |
| Settled/durable | Pass | Fee posts to `professional_fees`/`cash`; standing persists. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `manage_consultation` action `request` at `src/farmbench/tools/registry/consultation.ts:148`.
- Registration/availability: consultation entry order 39; alias `request_consultation` delegates to the same handler (`consultation.ts:379-390`).
- Handler: `requestConsultation(state, specialistId, topic, brief, clock, requestKey)` (`tools/registry/consultation.ts:157`).
- Engine mutation: fee multiplier and ledger post (`src/farmbench/engine/consultation.ts:400-475`); reputation +1 for vet/agronomist/nutritionist (`consultation.ts:477-509`).
- Scheduler/Night caller: `advanceConsultationNight` resolves replies and uses vet terms at `consultation.ts:527-565`.
- Persisted state/invariants: `ConsultationRecord.costCents`; `assertConsultationState`.
- Observation/alert: `vetConsultStanding`, `cropConsultantStanding`, `nutritionistConsultStanding` (`consultation.ts:1531-1567`).
- Ledger/NAV: `professional_fees` debit, `cash` credit.
- Source symbol: `src/farmbench/engine/consultation.ts#requestConsultation`.
- Evidence class: source-verified.

## Stage verdict

**Partially functional.** REP-01 is live: standing is published for nutritionist/agronomist but does not price their fees. Runtime not re-probed.
