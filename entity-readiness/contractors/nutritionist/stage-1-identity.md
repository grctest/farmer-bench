# Stage 1 — Identity, service ID and discovery

**Verdict: fully functional (technical discovery).** The `nutritionist` id, its published profile, its `nutrition` route, one tool registration and a complete provider-visible schema are all live in current source. This does **not** imply the advice is consequential (see stage 2).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Specialist id is exactly `nutritionist` | `src/farmbench/engine/consultation.ts:33` (`SPECIALISTS.nutritionist`), `:68` (`SpecialistId`), `:71` (`isSpecialistId`) | source-verified | Exposed | Pass |
| Label `Nutritionist`, fee 12000¢, lag 2d, accuracy 0.82, bias 0.10, conflict `true` | `src/farmbench/engine/consultation.ts:33-40` | source-verified | Exposed | Pass |
| `SPECIALIST_TOPICS.nutritionist = ['nutrition']` | `src/farmbench/engine/consultation.ts:99-108` (`SPECIALIST_TOPICS`, nutritionist at `:104`) | source-verified | Exposed | Pass |
| `consultationToolEntries` exposes one tool | `src/farmbench/tools/registry/consultation.ts:17` (`consultationToolEntries`), one entry at `:18-89` | source-verified | Exposed | Pass |
| Single registry entry, no shadow/duplicate | `src/farmbench/tools/registry.ts:25` (import), `:130` (single spread), `:432-441` (`TOOL_BY_NAME` throws on duplicate) | source-verified | Exposed | Pass |
| Tool name is `manage_consultation`, not `request_consultation` | `src/farmbench/tools/registry/consultation.ts:21` | source-verified | Exposed | Pass (doc drift: NUT-008) |
| Domain `observe`, phase `M/A/E`, no `available`/`prerequisite` gate | `src/farmbench/tools/registry/consultation.ts:22-24`; `src/farmbench/tools/registry.ts:498-517` (`availableToolsForState`) | source-verified | Reachable | Pass |
| Provider-visible, not a placeholder | `src/farmbench/tools/registry.ts:520-522` (`providerVisibleTools`), `:565-569` (`PLACEHOLDER_TOOL_NAMES`), `:444` (`installRegisteredToolNames`) | source-verified | Exposed | Pass |
| Exported schema admits every handler argument and alias | `src/farmbench/tools/registry.ts:243-256` (`fallbackInputSchema`), `:586-645` (`exportToolSchemas`); `src/farmbench/tools/input-schema-fallbacks.ts:574-590` (`fallbackArgKeysFor`); `input-schema-fallbacks.json` → `tools.manage_consultation = ['action','specialistId','specialist_id','topic','subject','brief','question']` | source-verified | Exposed | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` (domain `observe`, phase `M/A/E`, action `manage_consultation`) with `action` values `request` and `status` (`src/farmbench/tools/registry/consultation.ts:21-30,31,64`). Because no hand-written `inputSchema` exists, `TOOL_REGISTRY` assigns a closed generated schema (`src/farmbench/tools/registry.ts:392-397,406-413`) whose properties are the per-tool fallback keys **plus** `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:422-571,574-590`), so `action`, `verb`, `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question` are all expressible. Provider view is projected by `toolViewFor` / `exportToolSchemas` (`registry.ts:539-557,586-645`). `dry_run` is not injected: `observe` is absent from `DRY_RUN_DOMAINS` (`registry.ts:198-209`).
- **Registration / availability predicate.** `orderedTools` includes `consultationToolEntries` once (`registry.ts:113-130`); `TOOL_REGISTRY` sorts and asserts name uniqueness (`registry.ts:380-441`). `availableToolsForState` filters by phase (`isToolAvailableInPhase`, `registry-types.ts:118-126`) and optional `available`/`prerequisite`; this entry has none and is not in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-517`), so it is reachable from opening state in M/A/E with no herd, cash or certification prerequisite.
- **Handler.** `invoke` switches on `stringArgAny(input,'action','verb')` (`registry/consultation.ts:27-30`) and reads `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question` via `stringArgAny` (`:32-38`). Note `TOOL_ARG_ALIASES` (`registry-types.ts:206-269`) has no `specialist_id`/`subject`/`question` entries; alias support comes from the handler's `stringArgAny`, not from `normalizeToolArgKeys`.
- **Engine mutation.** `request` calls `requestConsultation(state, specialistId, topic, brief, state.clock)` (`registry/consultation.ts:39-45`); `status` is read-only (`:64-83`). No mutation occurs in stage 1 itself.
- **Scheduler / Night caller.** Not applicable to discovery; Night reply path is stage 3.
- **Persisted state + invariants.** On booking the consultation seam is written by `withConsultations` (`consultation.ts:172-180,263-272`) and validated by `assertConsultationState` (`invariants-extra.ts:1006-1044`) via the hub (`invariants.ts:133`).
- **Observation / alert.** `manage_consultation status` publishes `specialists: Object.keys(SPECIALISTS)` and per-request `specialistId`, `topic`, `brief`, `confidence`, `suggestion`, `conflictOfInterest` (`registry/consultation.ts:64-83`); the id is therefore discoverable through the tool even when not in the observation slice.
- **Ledger / NAV settlement.** No settlement at discovery; fee path is stage 9.
- **Exact source symbols / evidence class.** All rows above are `source-verified`; the design intent that consultations are "opt-in, bounded requests" is `committed-artifact` (`lat.md/information-programs.md#Professional consultations`, line 55).
- **Named cross-checks.** `SPECIALISTS` (`consultation.ts:16`), `SPECIALIST_TOPICS` (`:99`), `consultationToolEntries` (`tools/registry/consultation.ts:17`), `exportToolSchemas` (`tools/registry.ts:586`) — all present and live.

## Gaps carried forward

- NUT-008 (Low): the published/prompted tool name `request_consultation` does not exist; the shipped surface is `manage_consultation` with `action:'request'`. No second registration was added to paper over this.
