# Stage 1 — Booking

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Partial | `manage_consultation` (`tools/registry/consultation.ts:35-308`, order 92.6, phase M/A/E) + `consult_union_rep` (:312-364) in `TOOL_REGISTRY` via `consultationToolEntries` (`tools/registry.ts:147`). `request_consultation` alias entries exist (:379-396) and appear in `exportToolSchemas` (`registry.ts:851`) but not in `TOOL_REGISTRY`, so `providerVisibleTools`/`availableToolsForState`/`providerToolsForSession` (name-filtered, `providers/prompt.ts:1061-1068`) never offer it — F111-02 |
| Reachable | Pass | `requestConsultation` (`engine/consultation.ts:306-515`): specialist/topic scope (`SPECIALIST_TOPICS`), health needs livestock, brief ≥ minimum, duplicate key/brief window (90d), caps 24 total / 6 per specialist/year (`:95-107,388-399`) |
| Executed | Pass | Fee state-derived from `SPECIALISTS` table (vet × reputation multiplier only, `:400-411`); caller fee/reply fields not in schema (`additionalProperties:false`, `consultation.ts:43-45`) and never read by handler; arrival = `addInfoDays(lagDays)` (`:415-418`); one balanced ledger posting `professional_fees/cash` (`:452-476`); record id `CONSULT-y-d-n` (`:437`) |
| Effective | Pass | Status action publishes full specialist table (fee/lag/accuracy/bias/conflict/topics, `registry/consultation.ts:192-203`) |
| Observable/recoverable | Pass | Result returns id/cost/arrivalDay; `consultationAlerts` pending rows name enabling tool |
| Settled/durable | Pass | Record persisted in `extendedSystems.consultations.requests`; expiry stamped arrival+90d (`STALE_ADVICE_DAYS:105`, `:435`) |
| Repeatable/economical | Partial | Per-specialist cap 6/yr binds; cross-year arrival rejected outright (`:419-431` arrival.yearIndex>clock.yearIndex) even in multi-year runs — F111-05 |

## Trace

`manage_consultation action=request` (or `consult_union_rep`) → `requestConsultation(state, specialistId, topic, brief, clock, requestKey)` → validations → fee → ledger → `withConsultations` → Night `advanceConsultationNight` (`finance-system.ts:198`) → observation alerts/status → NAV via cash debit. Direct engine caller also exists: `engine/commands.ts:135`.
