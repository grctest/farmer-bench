# Stage 1 — Identity, service ID and discovery

**Verdict: fully functional (technical discovery).** The `agronomist` id, published profile, `crop` route, single registration and complete provider-visible argument schema are all live. This does not imply the advice is consequential (stages 2, 8).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Specialist id exactly `agronomist` | `src/farmbench/engine/consultation.ts:25` (`SPECIALISTS.agronomist`), `:68` (`SpecialistId`), `:71-73` (`isSpecialistId`) | source-verified | Exposed | Pass |
| Label `Crop consultant`, fee 15000¢, lag 3d, accuracy 0.86, bias 0.12, conflict `true` | `consultation.ts:25-32` | source-verified | Exposed | Pass |
| `SPECIALIST_TOPICS.agronomist = ['crop']` | `consultation.ts:99-108` (agronomist at `:103`) | source-verified | Exposed | Pass |
| `consultationToolEntries` exposes exactly one tool | `src/farmbench/tools/registry/consultation.ts:17-89` (single entry) | source-verified | Exposed | Pass |
| Single registry entry, no duplicate/shadow | `tools/registry.ts:25` (import), `:130` (single spread), `:432-441` (`TOOL_BY_NAME` throws on duplicate) | source-verified | Exposed | Pass |
| Tool name is `manage_consultation` not `request_consultation` | `tools/registry/consultation.ts:21` | source-verified | Exposed | Pass (drift: AGRO-006) |
| Domain `observe`, phase `M/A/E`, no `available`/`prerequisite` gate | `tools/registry/consultation.ts:22-24`; `tools/registry.ts:498-517` (`availableToolsForState`) | source-verified | Reachable | Pass |
| Provider-visible, not placeholder | `tools/registry.ts:520-522` (`providerVisibleTools`), `:565-569` (`PLACEHOLDER_TOOL_NAMES`), `:444` (`installRegisteredToolNames`) | source-verified | Exposed | Pass |
| Exported schema admits every handler arg and alias | `tools/registry.ts:243-256` (`fallbackInputSchema`), `:586-645` (`exportToolSchemas`); `tools/input-schema-fallbacks.ts:574-590`; JSON `tools.manage_consultation = ['action','specialistId','specialist_id','topic','subject','brief','question']` | source-verified | Exposed | Pass (no `required`: AGRO-007) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` (domain `observe`, phase `M/A/E`, `action: 'manage_consultation'`) with actions `request` (`tools/registry/consultation.ts:31-63`) and `status` (`:64-83`). No hand-written `inputSchema`, so `TOOL_REGISTRY` assigns a closed generated schema (`tools/registry.ts:392-397,406-413`) whose properties are per-tool fallback keys plus `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-571,574-590`), so `action`, `verb`, `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question` are expressible. Provider view via `toolViewFor`/`exportToolSchemas` (`registry.ts:539-557,586-645`). `dry_run` is not injected: `observe` is absent from `DRY_RUN_DOMAINS` (`registry.ts:198-209`).
- **Registration / availability predicate.** `orderedTools` includes `consultationToolEntries` once (`registry.ts:113-130`); `TOOL_REGISTRY` sorts and asserts name uniqueness (`:380-441`). `availableToolsForState` filters by phase (`isToolAvailableInPhase`, `registry-types.ts:118-126`) and optional `available`/`prerequisite`; this entry has none and is not in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-517`), so it is reachable from opening state in M/A/E.
- **Handler.** `invoke` switches on `stringArgAny(input,'action','verb')` (`tools/registry/consultation.ts:27-30`) and reads `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question` via `stringArgAny` (`:32-38`). `TOOL_ARG_ALIASES` (`registry-types.ts:206-269`) has no `specialist_id`/`subject`/`question` entries; alias support comes from `stringArgAny`, not `normalizeToolArgKeys` (`registry-types.ts:276-293`).
- **Engine mutation.** `request` calls `requestConsultation(state, specialistId, topic, brief, state.clock)` (`tools/registry/consultation.ts:39-45`); `status` is read-only (`:64-83`).
- **Scheduler / Night caller.** Not applicable to discovery; Night reply path is stage 3.
- **Persisted state + invariants.** Booking writes the consultation seam via `withConsultations` (`consultation.ts:172-180,263-272`), validated by `assertConsultationState` (`invariants-extra.ts:1006-1044`) through hub `assertStateInvariants` (`invariants.ts:42,133`).
- **Observation / alert.** `manage_consultation status` publishes `specialists: Object.keys(SPECIALISTS)` and per-request `specialistId`, `topic`, `brief`, `arrivalDay`, `confidence`, `suggestion`, `conflictOfInterest` (`tools/registry/consultation.ts:64-83`); the id is discoverable through the tool.
- **Ledger / NAV settlement.** None at discovery; fee is stage 9.
- **Exact source symbols / evidence class.** All rows `source-verified`; design intent that consultations are "opt-in, bounded requests" is `committed-artifact` (`lat.md/information-programs.md#Professional consultations:55`).
- **Named cross-checks.** `SPECIALISTS` `consultation.ts:16`, `SPECIALIST_TOPICS` `:99`, `consultationToolEntries` `tools/registry/consultation.ts:17`, `exportToolSchemas` `tools/registry.ts:586` — present and live.

## Gaps carried forward

- AGRO-006 (Low): `request_consultation` does not exist; shipped surface is `manage_consultation` with `action:'request'`.
- AGRO-007 (Low): no `required` argument alternatives on the generated schema.
