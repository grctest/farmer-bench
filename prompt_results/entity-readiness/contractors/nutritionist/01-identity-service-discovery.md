# Stage 1 - Identity, service ID and discovery

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Is the `nutritionist` one discoverable expert with a complete, provider-visible tool
surface? Checks: exactly one registry entry, correct phase/domain, complete schema,
no placeholder or shadow registration, `SPECIALISTS` profile and topic routing.

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Exposed | `SPECIALISTS.nutritionist` = label `Nutritionist`, 12,000 c, 2-day lag, 0.82 accuracy, 0.10 bias, `conflict: true` (`src/farmbench/engine/consultation.ts:53-60`) | Pass | source-verified |
| Exposed | `SPECIALIST_TOPICS.nutritionist = ['nutrition']` (`consultation.ts:160-169`, line 165); `CONSULT_TOPICS` includes `nutrition` (`:144-151`) | Pass | source-verified |
| Exposed | One canonical entry `manage_consultation` (order 92.6, domain `observe`, phase `M/A/E`) in `consultationToolEntries` (`src/farmbench/tools/registry/consultation.ts:59-357`), spread once at `src/farmbench/tools/registry.ts:149` | Pass | source-verified |
| Exposed | `TOOL_BY_NAME` throws on a duplicate name at construction (`registry.ts:908-917`); no shadow entry | Pass | source-verified |
| Exposed | Alias `request_consultation` (order 92.61) delegates to the same handler (`registry/consultation.ts:427-444`); alias map `CONSULTATION_TOOL_ALIASES` (`:32-34`) used by `TOOL_NAME_ALIASES` (`registry.ts:936-945`) | Pass with NUT-L2 | source-verified |
| Exposed | Hand-written schema lists `action`/`verb`, `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `id`/`requestId`, `secondId`/`secondConsultationId`, `requestKey`/`key`, `consultationId`; `allOf` requires an action verb and, for `request`, specialist + topic + brief alternatives (`registry/consultation.ts:67-163`); dispatch-side conditional required args at `registry.ts:625-634` | Pass with NUT-L3 | source-verified |
| Exposed | `exportToolSchemas` projects `providerVisibleTools()` (canonical + aliases) with `schemaVersion` 1 (`registry.ts:1157-1218`); `docs/reference/tools/observe-8.json` carries `manage_consultation` | Pass | source-verified + committed-artifact |
| Reachable | `availableToolsForState` has no `available` predicate for the consult tool, no `prerequisite`, and it is not in `LIVESTOCK_ONLY_TOOLS`; it is in the `M/A/E` phase index | Pass | source-verified |
| Executed | `invoke` dispatches `request`, `status`, `apply_advice`, `cancel`, `resolve_second_opinion`; unknown action -> `VALIDATION_ERROR` (`registry/consultation.ts:166-355`) | Pass | source-verified |

## Full trace

1. `SPECIALISTS` is a frozen literal keyed by specialist id; `SpecialistId` is
   `keyof typeof SPECIALISTS` and `isSpecialistId` uses `Object.hasOwn`
   (`consultation.ts:36-93`). The nutritionist row carries every advertised field.
2. `SPECIALIST_TOPICS` routes the `nutrition` topic to `nutritionist`; `requestConsultation`
   enforces the routing rather than treating the topic as free text (`consultation.ts:386-398`).
3. `consultationToolEntries` registers `manage_consultation`; `consultationAliasToolEntries`
   registers the `request_consultation` alias; `consult_union_rep` is a separate direct
   booking entry (`registry/consultation.ts:358-412`).
4. The registry spreads the group once (`registry.ts:149`), sorts by fractional order,
   and builds the frozen name index; the alias list is concatenated only in
   `providerVisibleTools()`/`availableToolsForState` (`registry.ts:948-970`, `1054-1088`).
5. `exportToolSchemas()` emits both names; the committed reference manifest confirms the
   canonical entry is on the published surface.
6. The nutritionist reply is only reachable through `manage_consultation`; there is no
   second nutritionist tool and no placeholder entry.

## Findings

- **NUT-L2** (Low): the alias inherits the canonical schema's `action`/`verb`
  requirement even though its handler forces `action=request`.
- **NUT-L3** (Low): no conditional required ids for `apply_advice`, `cancel`,
  `resolve_second_opinion`.
- **NUT-L8** (Low, committed-artifact drift): the NUT-008 test asserts object identity
  between the alias and canonical `findTool` results, which current source cannot satisfy.

## Stage result

**Pass.** One canonical registry entry plus one alias descriptor, correct domain and
phase, complete provider schema, correct specialist profile and topic routing; two Low
schema-ergonomics findings.
