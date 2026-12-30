# 1. Identity, service ID and how the agent discovers it

## Scope

Verify the specialist ID is exactly `nutritionist`; that `SPECIALISTS` carries
the display name, 12,000¢ fee, 2-day lag, 0.82 reliability, 0.10 bias,
`CONFLICT OF INTEREST = true` and `nutrition` topic; that `SPECIALIST_TOPICS`
routes `nutrition` to it; and that `consultationToolEntries` exposes
`request_consultation` once with a complete schema, with `exportToolSchemas`
publishing it provider-visible with every argument and alias.

## Evidence matrix

| Check | Tool / schema | Registration / availability | Handler | Mutation | Persistence / invariant | Observation | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Specialist catalog | `manage_consultation action=status` `specialists[]` | `TOOL_REGISTRY` | `consultationToolEntries` `status` | read-only | catalogue `SPECIALISTS` | `specialists` row | none | `consultation.ts#SPECIALISTS` | source-verified |
| ID `nutritionist` | id string | — | — | — | `SPECIALISTS.nutritionist` | status | — | `isSpecialistId` | source-verified |
| Display name | `label: 'Nutritionist'` | — | — | — | — | status row | — | `SPECIALISTS.nutritionist` | source-verified |
| Fee | `costCents: 12_000` | — | `requestConsultation` | ledger debit | `record.costCents` | status + alert `costCents` | `professional_fees` debit / `cash` credit | `SPECIALISTS.nutritionist` | source-verified |
| Lag | `lagDays: 2` | — | `requestConsultation` + `addInfoDays` | arrival stamp | `arrivalYearIndex/arrivalDay` | alert + notice | — | `consultation.ts#requestConsultation` | source-verified |
| Accuracy / bias | `accuracy: 0.82`, `bias: 0.1` | — | `advanceConsultationNight` | confidence/suggestion | `record.confidence` | status row | — | `advanceConsultationNight` | source-verified |
| Conflict | `conflict: true` | — | `requestConsultation` writes `conflictOfInterest`; `advanceConsultationNight` writes `conflictNoted` | persisted boolean | `assertConsultationState` requires equality with catalog | status + alert `conflictOfInterest` | — | `SPECIALISTS.nutritionist` | source-verified |
| Topic scope | `SPECIALIST_TOPICS.nutritionist = ['nutrition']` | — | `requestConsultation` topic checks | rejects out of scope | — | — | no charge | `consultation.ts#SPECIALIST_TOPICS` | source-verified |
| One canonical tool | `manage_consultation` | `consultationToolEntries` (order 92.6, domain observe, phase `M/A/E`) | single `invoke` | yes | — | — | — | `consultation.ts#consultationToolEntries` | source-verified |
| `request_consultation` alias | request-only schema with `specialistId|specialist_id`, `topic|subject`, `brief|question` | `CONSULTATION_TOOL_ALIASES` + `consultationAliasToolEntries` (order 92.61) | delegates to canonical `invoke` with `action=request` | yes | — | — | — | `consultationAliasToolEntries` | source-verified |
| Provider schema export | `exportToolSchemas()` | `providerVisibleTools()` includes aliases | — | — | — | — | — | `registry.ts#exportToolSchemas` | source-verified (schema check) |
| Availability | phase `M/A/E`; no `available`/`prerequisite` predicate | `availableToolsForState` includes `manage_consultation` and the alias in Morning/Afternoon/Evening | — | — | — | — | — | `registry.ts#availableToolsForState` | source-verified |
| No shadow registration | `listTools()` contains one `manage_consultation`; `request_consultation` is alias-only | asserted in test NUT-008 | — | — | — | — | — | `registry.ts#listTools`, `findTool` | source-verified |

## Trace

- **Exposed:** `SPECIALISTS.nutritionist` (`src/farmbench/engine/consultation.ts:59`)
  has `label: 'Nutritionist'`, `costCents: 12_000`, `lagDays: 2`,
  `accuracy: 0.82`, `bias: 0.1`, `conflict: true`. `SPECIALIST_TOPICS` maps
  `nutritionist: ['nutrition']`.
- **Registration:** `consultationToolEntries` exposes `manage_consultation`
  once (actions `request`, `status`, `apply_advice`, `cancel`,
  `resolve_second_opinion`). `consultationAliasToolEntries` exposes the
  provider-visible alias `request_consultation` whose schema requires
  specialist, topic and brief alternatives and forces `action=request` in the
  invoke wrapper.
- **Schema parity:** `TOOL_NAME_ALIASES` resolves `request_consultation` →
  `manage_consultation`; `CONDITIONAL_REQUIRED_TOOL_ARGS.manage_consultation`
  enforces the same request/apply/cancel required alternatives at the boundary.
- **Discovery:** `manage_consultation action=status` returns `specialists` rows
  (id, label, costCents, lagDays, accuracy, bias, conflict, topics),
  `budgetYearIndex`, `requestsUsed/Max`, `perSpecialistUsed`,
  `requestsUsedLifetime`, `maxPerSpecialist`, and `nutritionistStanding`.
- **Provider-visible export:** `exportToolSchemas()` maps over
  `providerVisibleTools()`, which includes `manage_consultation`,
  `request_consultation` and `consult_union_rep` (source-derived schema check).

## Stage outcome

**Exposed: fully functional (source-verified).** No duplicate/shadow
registration and no schema gap for the nutritionist action set. Runtime
behaviour not re-probed.
