# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict: Fully functional.** The union-rep engagement consumes only the
clock, cash/ledger and its own seam; it binds no work order, machine, field,
herd or worker, and writes no crop/livestock state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `requestConsultation` touches only consultation seam, ledger, cash | `src/farmbench/engine/consultation.ts:246-274` | source-verified |
| `advanceConsultationNight` writes only consultation records and notices | `consultation.ts:291-344` | source-verified |
| No work-order/machine/field/herd import or mutation in the module | import list `consultation.ts:9-13` (rng, clock, info-state, ledger, FarmState) | source-verified |
| Consultation tools carry no `prerequisite` domain | `src/farmbench/tools/registry/consultation.ts:17-27` | source-verified |
| Labour availability is crew capacity only; home life explicitly out of scope | `lat.md/machinery-labor.md:19-23`; prompt §5 | committed-artifact |
| Letter dispatch does not mutate crop/livestock state for `consult_union_rep` | `src/farmbench/tools/registry/letters.ts:44-53` | source-verified |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request',
  specialistId:'union_rep', topic:'labour', brief}`; accepts no `fieldId`,
  `herdId`, `machineId`, `operator`, `workerId`, `lotId` or quantity argument
  (schema keys as stage 1).
- **Registration / availability predicate.** No `prerequisite`, no
  `available` predicate, no `LIVESTOCK_ONLY_TOOLS` membership
  (`registry.ts:485-516`), so no hidden machine-capacity, inventory or herd
  dependency gates the engagement.
- **Handler.** `registry/consultation.ts:27-87` → `requestConsultation`.
- **Engine mutation.** `withConsultations` replaces only the consultation seam
  (`consultation.ts:171-180`); the returned state additionally replaces `ledger`
  and `finance.cashCents` (`:263-272`). No field, herd, crop, machine, work
  order or worker object is written.
- **Scheduler / Night caller.** `advanceConsultationNight` at
  `finance-system.ts:139` writes consultation records and notices only; it does
  not call the scheduler or any production gate.
- **Persisted state + invariants.** `assertConsultationState`
  (`invariants-extra.ts:1006-1044`) validates the seam in isolation; the hub
  also checks ledger/cash consistency (`invariants.ts:96,123,133`).
- **Observation / alert.** `consultationAlerts` (`consultation.ts:348-369`),
  `manage_consultation status` (`registry/consultation.ts:64-83`).
- **Ledger / NAV settlement.** Single `professional_fees`/`cash` posting;
  NAV sees it via `cash` (`scoring.ts:508,865-886`).
- **Exact source symbols.** `requestConsultation` (`consultation.ts:183`),
  `withConsultations` (`:172`), `advanceConsultationNight` (`:282`),
  `availableToolsForState` (`registry.ts:498`), `assertConsultationState`
  (`invariants-extra.ts:1006`).

## Findings referenced

None. This stage is source-verified clean: the engagement's only state effects
are the consultation record and the fee debit, as the prompt requires. The
converse limitation (record has no consumer) is H-2 in stage 2/7.
