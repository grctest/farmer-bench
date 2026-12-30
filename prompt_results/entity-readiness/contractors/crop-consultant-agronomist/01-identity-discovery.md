# Stage 1 — Identity, service ID and discovery

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

The specialist id is exactly `agronomist` in `SPECIALISTS`, carrying display
name "Crop consultant", 15,000¢, 3-day lag, 0.86 accuracy, 0.12 bias and
`conflict: true`. `SPECIALIST_TOPICS.agronomist` is `['crop']`. The public
surface is the single `manage_consultation` tool plus a provider-visible
`request_consultation` alias; no duplicate registry entry exists.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Specialist id and profile | `manage_consultation action=status` exposes `specialists[]` with `id`, `label`, `costCents`, `lagDays`, `accuracy`, `bias`, `conflict`, `topics` | `consultationToolEntries` order 92.6, `domain: 'observe'`, `phase: 'M/A/E'`; no `available`/`prerequisite` predicate, admitted in `availableToolsForState` on phase alone | `status` branch reads `SPECIALISTS` and `SPECIALIST_TOPICS` | `assertConsultationState` rejects a record whose `conflictOfInterest` != `SPECIALISTS[id].conflict` or whose fee != catalog fee | `manage_consultation` description advertises 15000c / 3-day / 0.86 / 0.12 disclosed bias | n/a | `engine/consultation.ts#SPECIALISTS` (`agronomist`), `#SPECIALIST_TOPICS`; `tools/registry/consultation.ts#consultationToolEntries` | source-verified |
| Topic routing | `manage_consultation action=request` (`specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`) | same | `requestConsultation` checks `CONSULT_TOPICS` then `SPECIALIST_TOPICS[specialistId].includes(topic)`; `crop` → agronomist only | `topic` persisted as `ConsultTopic`; invariant checks membership in `CONSULT_TOPIC_IDS` | `status` publishes `topics: ['crop']` per specialist | n/a | `engine/consultation.ts#SPECIALIST_TOPICS`, `#requestConsultation`, `#CONSULT_TOPICS` | source-verified |
| Tool exposure (canonical) | `manage_consultation`; closed schema with `action`/`verb`, `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `id`/`requestId`/`consultationId`, `secondId`/`secondConsultationId`, `requestKey`/`key`; `additionalProperties: false` | `consultationToolEntries` (`order: 92.6`); `TOOL_REGISTRY`; `providerVisibleTools()` includes it; `exportToolSchemas()` publishes it with `allOf` conditional-required alternatives (`request` requires specialist+topic+brief; `apply_advice` requires an id; `cancel`/`resolve_second_opinion` require an id) | `consultationToolEntries[0].tool.invoke` dispatches `request`/`status`/`apply_advice`/`cancel`/`resolve_second_opinion`; unknown action → `VALIDATION_ERROR` | `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` projection applies via `withDeclaredRequiredArgs` | `status` is valid with no `request` args (no action-conditional over-requirement) | n/a | `tools/registry/consultation.ts#consultationToolEntries`; `tools/registry.ts#exportToolSchemas`, `#providerVisibleTools`, `#availableToolsForState`, `#withDeclaredRequiredArgs` | source-verified |
| Provider-visible alias | `request_consultation` (request-only schema: requires `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`; optional `requestKey`/`key`; `additionalProperties: false`) | `consultationAliasToolEntries` (`order: 92.61`) spread from canonical tool; appended by `providerVisibleTools`; `CONSULTATION_TOOL_ALIASES` maps it to `manage_consultation` for `resolveToolName`; `availableToolsForState` exposes it when the canonical name is admitted | Alias `invoke` calls canonical tool with `{...args, action: 'request'}` — no second dispatcher or ledger path | `findTool('request_consultation')` returns the alias definition (not the canonical object) | `exportToolSchemas().find(e => e.name === 'request_consultation')` exists; `INFORMATION_DOMAIN_TOOL_NAMES` includes both names | n/a | `tools/registry/consultation.ts#consultationAliasToolEntries`, `#CONSULTATION_TOOL_ALIASES`; `tools/registry.ts#TOOL_NAME_ALIASES`, `#findTool`, `#ALIAS_TOOL_ENTRIES` | source-verified |
| No duplicate / shadow registration | n/a | `TOOL_REGISTRY` uniqueness is enforced at module load (`duplicate tool name in registry`) | `listTools()` contains `manage_consultation` exactly once and not `request_consultation`; the alias is only in `ALIAS_TOOL_BY_NAME` | n/a | n/a | n/a | `tools/registry.ts#TOOL_BY_NAME`, `#ALIAS_TOOL_BY_NAME`, `#listTools` | source-verified |

## Trace

1. **Discovery.** `get_observation` (`buildObservation`) surfaces
   `consultationAlerts(state)` through `buildObservationTail`'s alert fan-in, and
   `get_info_network`-style advice readouts publish
   `PUBLISHED_ADVICE_SOURCES` (including `crop_consultant`). A pending consult
   alert carries `specialistId`, `specialistLabel`, `topic`, `arrivalDay`,
   `briefQuality`, `conflictOfInterest`, `costCents`, budget counters, and an
   `enablingTool`.
2. **Cheap pre-purchase read.** `manage_consultation action=status` publishes the
   whole `SPECIALISTS` table, per-specialist usage (current year and lifetime),
   `MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`, and
   `cropConsultantStanding`.
3. **Schema completeness.** Every string the handler reads has at least one
   admitted key: `action`/`verb`, `specialistId`/`specialist_id`,
   `topic`/`subject`, `brief`/`question`, `requestKey`/`key`,
   `id`/`requestId`/`consultationId`, `secondId`/`secondConsultationId`.
4. **Phase/availability.** The tool is phase `M/A/E`, domain `observe`. It has no
   `available` predicate, no `prerequisite`, is not a placeholder and is
   `agentSafe !== false`, so `availableToolsForState(state, phase)` includes it in
   every non-Night phase, including a fresh starting state. `request_consultation`
   is included by the alias admission rule
   (`admittedNames.has(resolveToolName(alias.name))`).
5. **Dispatch.** `invokeTool` → `findTool(name)` → alias-or-canonical →
   `validateToolArgs` (closed schema + `allOf`) → handler. Alias and canonical
   share one `invoke` closure so the action rewrite cannot diverge.

## Defects touching this stage

- **AGRO-07 (Low, test drift):** `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`
  `AGRO-006` asserts `expect(findTool('request_consultation')).toBe(findTool('manage_consultation'))`.
  Current source returns the distinct `consultationAliasToolEntries` definition
  from `ALIAS_TOOL_BY_NAME`, so object identity no longer holds (behaviourally it
  still routes to the canonical invoke). Not a product defect; reported for
  completeness.
- Documentation nuance (not a defect): the prompt says
  `consultationToolEntries` exposes `request_consultation`; in current source the
  alias lives in the separate `consultationAliasToolEntries`, which is the
  provider-visible surface (`exportToolSchemas` enumerates both names).
