# Stage 1 - Booking

Each specialist has a published fee, lag and accuracy cap; a caller-forged fee or reply is rejected.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_consultation` (request/status/apply_advice/cancel/resolve_second_opinion) and `consult_union_rep` ([[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]]) |
| Reachable | Pass | Cash check against `SPECIALISTS.costCents` * state-derived multiplier (`consultation.ts:400-414`) |
| Executed | Pass | [[src/farmbench/engine/consultation.ts#requestConsultation]] posts one balanced ledger entry and persists a record (`consultation.ts:436-476`) |
| Fee not forged | Pass | Fee derived from `SPECIALISTS`; only the vet fee is scaled by persisted standing (`402-411`) |
| Reply not forged | Pass | Reply fields written only by `advanceConsultationNight` (`527-646`) |
| Caps | Pass | `MAX_CONSULTATIONS` and `MAX_CONSULTS_PER_SPECIALIST = 6` (`consultation.ts:95-101`, `388-399`) |
| Scope | Pass | Topic must be in `SPECIALIST_TOPICS` (`322-337`) |

## Trace

- Tool/schema: `manage_consultation` action=request (specialistId/topic/brief or aliases), phase `M/A/E`.
- Handler: `consultation.ts:148-184`.
- Engine mutation: append `ConsultationRecord`, post `professional_fees`/`cash`, adjust reputation for vet/agronomist/nutritionist.
- Scheduler/Night: `advanceConsultationNight` resolves on the arrival day.
- Persisted state: `extendedSystems.consultations.requests`.
- Observation: `consultationAlerts` (`1329-1404`), `manage_consultation action=status`.
- Ledger/NAV: fee debit; cash recomputed from the ledger.
- Source symbol: [[src/farmbench/engine/consultation.ts#requestConsultation]]. Evidence class: **source-verified**.

Booking is fully functional.
