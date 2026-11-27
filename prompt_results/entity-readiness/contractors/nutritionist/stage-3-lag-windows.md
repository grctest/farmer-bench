# Stage 3 — Best and worst time to hire: lag windows and production cycles

**Verdict: partially functional.** The 2-day reply lag is enforced by code, but the observation surface provides no ration/FCR/mineral trend with which to time the hire, and a late-horizon request pays the fee without receiving a reply inside the run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lagDays = 2` for nutritionist | `src/farmbench/engine/consultation.ts:33-40` | source-verified | Exposed | Pass |
| Request schedules reply 2 days ahead using state clock, not caller | `consultation.ts:227-230` (`addInfoDays`), `:239-242` (record dates), handler uses `state.clock` at `tools/registry/consultation.ts:44` | source-verified | Reachable / Executed | Pass |
| `advanceConsultationNight` enforces the lag | `consultation.ts:289` (`now`), `:293-297` (`now < arrival ... return request`) | source-verified | Executed | Pass |
| Date arithmetic crosses years correctly | `src/farmbench/engine/info-state.ts:196-205` (`addInfoDays`); `consultation.ts:289` ordinal comparison | source-verified | Settled+durable | Pass |
| Observations show ration/FCR/mineral state before committing | `consultationAlerts` only emits "Consult requested/reply pending from <id>" (`consultation.ts:354-367`); herd/FCR readouts exist elsewhere (`observe-views.ts` herd views) but no consult-specific timing view | source-verified | Observable | Fail |
| Late request (day 364/365) can charge without in-run reply | `requestConsultation` charges immediately (`consultation.ts:246-262`); arrival computed past horizon (`info-state.ts:200-204`); no horizon guard found | source-verified | Repeatable+economical | Fail (NUT-006) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` `action:'request'` with `action|verb|specialistId|specialist_id|topic|subject|brief|question` admitted by the generated closed schema (`tools/registry.ts:243-256,392-413`; `input-schema-fallbacks.ts:574-590`). No caller-supplied `arrivalDay`/`lagDays` key exists in the schema.
- **Registration / availability predicate.** M/A/E, no prerequisite (`tools/registry/consultation.ts:22-24`; `tools/registry.ts:498-517`). Available on opening day and up to day 365.
- **Handler.** `requestConsultation(state, specialistId, topic, brief, state.clock)` (`tools/registry/consultation.ts:39-45`) — clock is read from state; caller cannot forge reply day.
- **Engine mutation.** Writes requested/arrival dates onto the record (`consultation.ts:233-245`) and posts the fee (`:246-262`). Night resolver checks `now < arrivalYearIndex*365 + arrivalDay` before resolving (`:293-297`).
- **Scheduler / Night caller.** `createFinanceSystem` Night pass calls `advanceConsultationNight` after `covenantsNight` (`finance-system.ts:139`); finance is unconditional in `standardSystemNames`/`createStandardSystems` (`systems.ts:136-154,206-215`), executed by `runTick` (`tick.ts:80-105`). The four-phase clock is `PHASE_WINDOWS` (`lat.md/simulation.md:11`, `committed-artifact`).
- **Persisted state + invariants.** Arrival/requested days validated 1..365 by `assertConsultationState` (`invariants-extra.ts:1027-1030`); `arrivalYearIndex` is not validated there (Low drift, part of NUT-007).
- **Observation / alert.** Pending alert message includes specialist id only (`consultation.ts:363-366`); no reply day, no FCR/mineral context; `CONSULT_REPLY_READY` notice has no enabling tool (`observe-alerts.ts:1495-1547`).
- **Ledger / NAV settlement.** Fee posts on request only; no settlement at reply (`consultation.ts:246-262` vs `:331-344`).
- **Exact source symbols / evidence class.** Source-verified throughout. Reference to "2-day lag fits inside the feeding cycle" is prompt intent only; no code binds consult timing to phase-feed transitions (`lat.md/livestock-systems.md#Nutrition and growth`, `committed-artifact`).
- **Runtime status.** Not re-probed; the lag arithmetic is proven from source only.

## Gaps

- NUT-006 (Medium): a consult booked in the final two days of the horizon is charged but cannot resolve in-run.
- NUT-005 (Medium): no timing/state context in observation; the "best time to hire" decision is left entirely to the agent's other read tools.
