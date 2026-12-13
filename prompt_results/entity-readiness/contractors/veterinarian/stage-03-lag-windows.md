# Stage 3 - Best and worst time to hire: lag windows and escalation

Verdict: **Fully functional** (advisory timing only; no runtime timing was probed).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Two-day lag is scheduled at booking | `arrival = addInfoDays({yearIndex, day}, SPECIALISTS.vet.lagDays)` | source-verified: `src/farmbench/engine/consultation.ts:415-433` |
| Reply is not delivered early | `advanceConsultationNight` resolves only when `now >= arrivalYearIndex*365 + arrivalDay`; before that the request is returned unchanged | source-verified: `consultation.ts:527-555` |
| Night is the only resolver | `createFinanceSystem` calls `advanceConsultationNight`; no tool path writes `suggestion`/`confidence` | source-verified: `src/farmbench/engine/finance-system.ts:196`; `consultation.ts:527-722` |
| Horizon guard | a request whose reply would cross into the next year returns `VALIDATION_ERROR` (`arrivalYearIndex`) before any charge | source-verified: `consultation.ts:419-433` |
| Wasted early consult is possible | a health consult only requires `livestock.length > 0`, not a sick herd; `call_vet` later refuses a healthy herd | source-verified: `consultation.ts:341-349`; `src/farmbench/engine/livestock/call-vet.ts:37-42` |
| Herd trajectory is visible before committing | `get_herd_status`/observation expose health, disease and quarantine; the consult alert carries the reply day | source-verified: `lat.md/livestock-systems.md#Disease and health`; `consultation.ts:1329-1365` |
| Late reply is bounded | the lag is two days regardless of herd severity; no expedite path exists | source-verified: `consultation.ts:36-43,400-420` |

## Notes

- The lag is a fixed calendar lag on the run clock, not business days; `addInfoDays` wraps at 365.
- There is no priority/expedite option, so the "best time" is a planning decision for the agent (consult early on symptoms) rather than a mechanic.
- No runtime probe was performed; timing claims are source-derived.
