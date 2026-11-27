# Stage 1 — Identity, service ID and discovery

**Stage verdict: Fully functional** (no finding; generic `verb` alias not enumerated in the closed schema is a cosmetic note, not a blocker).

The `lawyer` entry carries the specified identity, the tool is registered once and provider-visible, and the exported schema admits every handler argument and alias.

## Public tool / action and exact schema

- Public tool: **`manage_consultation`** (domain `observe`, action `manage_consultation`, phase `M/A/E`), invoked with `action=request|status` (`src/farmbench/tools/registry/consultation.ts:17-30`).
- `request` reads `specialistId` (alias `specialist_id`), `topic` (alias `subject`), `brief` (alias `question`) via `stringArgAny` (`.../registry/consultation.ts:32-38`).
- Provider-facing closed schema: generated fallback whose recorded key set for `manage_consultation` is exactly `['action','specialistId','specialist_id','topic','subject','brief','question']` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools` map; loaded at runtime by `src/farmbench/tools/input-schema-fallbacks.ts:14-16`), merged with `COMMON_TOOL_ARG_KEYS` by `fallbackArgKeysFor` (`.../input-schema-fallbacks.ts:574-590`). `exportToolSchemas` projects this at `src/farmbench/tools/registry.ts:586-645`.
- Dispatch validation uses the broad domain schema (`src/farmbench/runner/tool-validation.ts:39-71`, `registry.ts:411`), so all aliases reach the handler.

## Registration / availability predicate

- `consultationToolEntries` declares exactly one entry (order 92.6) at `.../registry/consultation.ts:17-90`; spread once at `registry.ts:130`.
- `TOOL_BY_NAME` throws on duplicates (`registry.ts:432-441`). No placeholder, no shadow/second registration.
- Not in `DRY_RUN_DOMAINS` (`registry.ts:198-209`) nor `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-495`); no `available`/`prerequisite`. `providerVisibleTools()` (`registry.ts:520-522`) and `exportToolSchemas()` publish it unconditionally. `installRegisteredToolNames` at `registry.ts:444`.
- `availableToolsForState` (`registry.ts:498-517`) includes it in M/A/E with no hidden opening-state gate.

## Handler / engine mutation

- `.../registry/consultation.ts:27-87` switches on `action`; `request` calls `requestConsultation(state, specialistId, topic, brief, state.clock)` — clock is engine-supplied, not caller-forged.
- `status` returns `Object.keys(SPECIALISTS)` plus persisted requests (`.../registry/consultation.ts:64-83`).

## Scheduler / Night caller

No scheduler call at booking. Reply resolution is Night-only (`src/farmbench/engine/finance-system.ts:139`).

## Persisted state and invariants

- `ConsultationState.requests` on `extendedSystems?.consultations` (`engine/consultation.ts:138-148,165-180`), canonically omitted when unused.
- `assertConsultationState` (`engine/state/invariants-extra.ts:1006-1044`) enforces 24/6 caps, unique IDs, valid specialist/topic/suggestion, 1..365 arrival day.

## Observation / alert

`manage_consultation status` and `consultationAlerts` folded into `buildObservation` (`engine/observe-views.ts:49,2147`).

## Ledger / NAV settlement

Booking posts 30,000¢ to `professional_fees` / `cash` (`engine/consultation.ts:246-262`); detailed in stage 10.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `SPECIALISTS` / `lawyer` profile | `src/farmbench/engine/consultation.ts:16-65` / `49-56` |
| `isSpecialistId` | `src/farmbench/engine/consultation.ts:71-73` |
| `SPECIALIST_TOPICS` / `lawyer:['contract']` | `src/farmbench/engine/consultation.ts:99-108` / `106` |
| `CONSULT_TOPICS` | `src/farmbench/engine/consultation.ts:83-90` |
| `consultationToolEntries` | `src/farmbench/tools/registry/consultation.ts:17-90` |
| `TOOL_REGISTRY` / `TOOL_BY_NAME` | `src/farmbench/tools/registry.ts:380-429` / `432-441` |
| `providerVisibleTools` / `exportToolSchemas` | `src/farmbench/tools/registry.ts:520-522` / `586-645` |
| `TOOL_ARG_KEYS_BY_NAME` / `fallbackArgKeysFor` | `src/farmbench/tools/input-schema-fallbacks.ts:14-16` / `574-590` |
| `stringArgAny` | `src/farmbench/tools/registry-types.ts:183-194` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Exactly one registry entry; no duplicate/shadow | Pass | source-verified |
| Exposed | Provider-visible; exported schema admits all args/aliases | Pass | source-verified |
| Reachable | Correct domain/phase; no hidden opening-state gate | Pass | source-verified |
| Executed | Dispatcher validates/normalizes then calls real handler | Pass | source-verified |
| Observable | Specialist list and request list via `status` | Pass | source-verified |
| Settled | Fee posts once at booking | Pass | source-verified |
| Repeatable | Deterministic catalog; no caller-supplied ID | Pass | source-verified |

## Regression scenarios

- **Positive:** `exportToolSchemas()` contains exactly one `manage_consultation` whose `inputSchema.properties` includes `action`, `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question`; a `request` with `specialist_id='lawyer', subject='contract', question='...'` is accepted by dispatch.
- **Negative:** registering a second `manage_consultation` throws at module load; `specialistId='lawyer'` with `topic='crop'` returns `VALIDATION_ERROR` with `data.field='topic'`.

Runtime: **not re-probed**.
