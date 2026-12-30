# Stage 1 — Identity, service ID and discovery

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

The vet specialist, its topic scope and its booking tool are exposed exactly
once, are provider-visible, and admit the request action with a complete
schema. The wider tool registry renames the booking surface
`manage_consultation` with a provider-visible `request_consultation` alias.

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_consultation` (`action`/`verb`; request branch requires `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`) | `consultationToolEntries` order 92.6; the only registration of that name; `domain: observe`, `phase: 'M/A/E'`; no `available` predicate | `manage_consultation` case `request` → `requestConsultation` | `extendedSystems.consultations.requests`; `assertConsultationState` validates `specialistId`, topic, brief, cost, quality | Pending alert created by `consultationAlerts`; `buildObservation` includes it | `postLedgerEntry`: debit `professional_fees`, credit `cash` | `consultation.ts#SPECIALISTS`, `#SPECIALIST_TOPICS`, `#requestConsultation`; `tools/registry/consultation.ts#consultationToolEntries` | source-verified |
| Exposed (alias) | `request_consultation` (alias schema requires specialist/topic/brief alternatives, no action needed) | `consultationAliasToolEntries` order 92.61; `CONSULTATION_TOOL_ALIASES.request_consultation = 'manage_consultation'`; added by `availableToolsForState` when canonical is admitted | Delegates to canonical handler with `{...args, action:'request'}` | Same record and ledger path as `manage_consultation request` | Same alerts | Same ledger path | `consultation.ts#requestConsultation`; `tools/registry/consultation.ts#consultationToolEntries`, `#consultationAliasToolEntries`; `tools/registry.ts#TOOL_NAME_ALIASES`, `#availableToolsForState` | source-verified |
| Provider-visible | `exportToolSchemas` projects every `providerVisibleTools()` entry (`TOOL_REGISTRY` + `ALIAS_TOOL_ENTRIES`, filtered by `isAgentAdmitted`) | `isAgentAdmitted` rejects only placeholder/agentSafe false; `manage_consultation` and the alias qualify | n/a | n/a | n/a | n/a | `tools/registry.ts#providerVisibleTools`, `#exportToolSchemas`, `#isAgentAdmitted` | source-verified |
| Specialist identity | `SPECIALISTS.vet` = `{ label: 'Veterinarian', costCents: 25000, lagDays: 2, accuracy: 0.9, bias: 0.04, conflict: false }` | `isSpecialistId('vet') === true` | `requestConsultation` rejects unknown ids with `UNKNOWN_SPECIALIST` | Stored on each `ConsultationRecord` | `manage_consultation status` publishes all six specialists; vet standing included | n/a | `src/farmbench/engine/consultation.ts#SPECIALISTS`, `#isSpecialistId` | source-verified |
| Topic scope | `CONSULT_TOPICS` includes `health`; `SPECIALIST_TOPICS.vet === ['health']` | A topic outside the vet's list is refused before booking | `requestConsultation` returns `VALIDATION_ERROR` with `field: 'topic'`, `reason: 'topic outside specialist scope'` | No record written; no ledger posting | n/a | n/a | `src/farmbench/engine/consultation.ts#CONSULT_TOPICS`, `#SPECIALIST_TOPICS`, `#requestConsultation` | source-verified |

## Trace

1. **Discovery.** `SPECIALISTS` at `engine/consultation.ts:42` publishes the
   `vet` entry. `manage_consultation action=status` maps
   `Object.entries(SPECIALISTS)` into the response with `id`, `label`,
   `costCents`, `lagDays`, `accuracy`, `bias`, `conflict`, `topics` and
   `vetStanding` (`tools/registry/consultation.ts#consultationToolEntries`).
2. **Tool exposure.** `consultationToolEntries` is spread into `TOOL_REGISTRY`
   (`tools/registry.ts:150`) exactly once. `exportToolSchemas` derives its
   schema from the same `providerVisibleTools()` set used by dispatch, so the
   booking tool and its alias are visible to the provider.
3. **Schema parity.** The request branch requires
   `specialistId|specialist_id`, `topic|subject`, `brief|question` whenever
   `action` or `verb` is `request`; unknown keys are rejected by
   `additionalProperties: false`. The alias forces `action=request` and requires
   only the three alternatives.
4. **Reachability.** `manage_consultation` has no `available` predicate, no
   prerequisite, and phase `M/A/E`; `availableToolsForState` admits it whenever
   the phase is interactive. `requestConsultation` then enforces herd
   presence for `health` (a healthy herd is allowed to be consulted, since the
   consult is advisory).
5. **Identity.** The specialist id is exactly `vet`; there is no shadow or
   duplicate registration (`rg` shows one `name: 'manage_consultation'`).

## Findings touching this stage

- None for identity/discovery.
- Related: `VETR-08` (the separate `manage_livestock` procedure actions are
  not listed in that tool's description).
