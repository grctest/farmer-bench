# Stage 1 — Identity, service ID and discovery

**Stage verdict: Partially functional.** The `union_rep` catalog identity and
the single registered tool are source-verified and correct, but the advertised
second tool (`consult_union_rep`) is not registered, and fee/lag/topic are not
published to the agent before committing.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `union_rep` entry: fee 5,000¢, lag 1 day, accuracy 0.80, bias 0.06, `conflict:false` | `src/farmbench/engine/consultation.ts:57-64` (`SPECIALISTS.union_rep`) | source-verified |
| Fastest lag is the union rep's 1 day (vet 2, nutritionist 2, agronomist 3, accountant 5, lawyer 6) | `consultation.ts:16-65` | source-verified |
| Qualified topic is `labour` | `consultation.ts:99-108` (`SPECIALIST_TOPICS.union_rep`) | source-verified |
| `consultationToolEntries` registers exactly one tool, `manage_consultation` | `src/farmbench/tools/registry/consultation.ts:17-90` | source-verified |
| Registry spread once; duplicate names throw | `src/farmbench/tools/registry.ts:130`, `:432-441` | source-verified |
| Provider schema admits `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question` | `src/farmbench/tools/input-schema-fallbacks.json` → `tools.manage_consultation` | source-verified |
| `exportToolSchemas` publishes provider-visible tools only | `registry.ts:520-522`, `:586-645` | source-verified |
| `consult_union_rep` is not a registered tool | `src/` scan: no `consultationToolEntries` entry; only internal letter string at `src/farmbench/engine/letters.ts:43` and `src/farmbench/tools/registry/letters.ts:44-53` | source-verified |
| `manage_consultation status` publishes only `Object.keys(SPECIALISTS)` — no fee, lag, accuracy, bias or topic | `src/farmbench/tools/registry/consultation.ts:64-83` | source-verified |
| Design docs describe one consultation tool (`manage_consultation`), not a letter tool | `lat.md/information-programs.md:51-55` | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation` (domain
  `observe`, phase `M/A/E`, action `manage_consultation`)
  `src/farmbench/tools/registry/consultation.ts:19-27`. Generated closed input
  schema keys from `fallbackArgKeysFor('manage_consultation')`: `action`,
  `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question`
  plus `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:573-590`,
  `:422-491`; JSON `tools.manage_consultation`). No `required` alternatives are
  declared for this tool (`src/farmbench/tools/registry.ts:259-313,351-375`).
  The advertised `consult_union_rep` tool has **no** registry entry and **no**
  exported schema — an agent calling it by name receives `UNKNOWN_TOOL`
  (`src/farmbench/runner/dispatcher.ts:937-963`).
- **Registration / availability predicate.** `TOOL_REGISTRY` is built from
  ordered domain entries (`registry.ts:380-429`), indexed by unique name
  (`:432-441`), projected by phase (`isToolAvailableInPhase`,
  `src/farmbench/tools/registry-types.ts:118-126`) and state
  (`availableToolsForState`, `registry.ts:498-517`). `manage_consultation` has
  no `available`/`prerequisite` predicate, so it is visible in all interactive
  phases on any opening state. `providerVisibleTools()` excludes only
  placeholders (`registry.ts:520-522`); this tool is not a placeholder.
- **Handler.** `consultationToolEntries[0].tool.invoke` switches `action`
  between `request` and `status` (`registry/consultation.ts:27-87`). `request`
  reads `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`
  via `stringArgAny` and calls `requestConsultation(state, …, state.clock)`.
- **Engine mutation.** `requestConsultation` (`consultation.ts:183-275`) — see
  stage 5/10 trace. `status` is read-only.
- **Scheduler / Night caller.** Not applicable to registration; the Night
  resolution caller is traced in stages 3–4.
- **Persisted state + invariants.** `ConsultationState.requests` on the
  optional `extendedSystems.consultations` seam (`consultation.ts:138-148`),
  guarded by `assertConsultationState`
  (`invariants-extra.ts:1006-1044`) via `assertStateInvariants`
  (`invariants.ts:133`).
- **Observation / alert.** `consultationAlerts` feeds observation
  (`observe-views.ts:49,2147`); `status` also projects request rows including
  `specialistId` and `conflictOfInterest` but not fee/lag/accuracy/bias
  (`registry/consultation.ts:69-80`).
- **Ledger / NAV settlement.** Identity is independent of settlement; see
  stage 10 for the debit.
- **Exact source symbols.** `SPECIALISTS`, `SpecialistId`, `isSpecialistId`,
  `SPECIALIST_TOPICS`, `CONSULT_TOPICS` (`consultation.ts:16,68,71,99,83`);
  `consultationToolEntries` (`registry/consultation.ts:17`); `TOOL_REGISTRY`,
  `TOOL_BY_NAME`, `availableToolsForState`, `providerVisibleTools`,
  `exportToolSchemas` (`registry.ts:380,432,498,520,586`); `letterDispatcher`
  (`registry/letters.ts:36`); `LETTER_TEMPLATES.union_notice`
  (`letters.ts:39-46`).

## Findings referenced

- **H-1** — `consult_union_rep` is not a registered tool (phantom second path).
- **H-3** — fee/lag/accuracy/bias/topic are not discoverable before paying.
- **L-1** — design docs do not document the letter-tool name or wage/condition
  advice.
