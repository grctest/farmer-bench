# Stage 1 — Identity, service ID and discovery

**Stage verdict: Fully functional** (one Low naming-drift finding, `VET-06`).

The `vet` specialist is correctly published in `SPECIALISTS`, routed from the `health` topic, exposed exactly once through the registry, and exported provider-visible with a closed schema that admits every handler argument and alias.

## Public tool / action and exact schema

- Public tool: **`manage_consultation`** (domain `observe`, action `manage_consultation`, phase `M/A/E`), invoked with `action=request|status`.
- `request` reads `specialistId` (`alias specialist_id`), `topic` (`alias subject`), `brief` (`alias question`) via `stringArgAny` at `tools/registry/consultation.ts:32-38`.
- Provider-facing input schema is the generated closed fallback for `manage_consultation`, whose recorded key set is exactly `['action','specialistId','specialist_id','topic','subject','brief','question']` (`tools/input-schema-fallbacks.json`, confirmed by direct JSON read). Dispatch validation uses the broad domain schema (`tools/registry.ts:411` `validationSchemaFor('observe')`, `runner/tool-validation.ts:39-71`), so every alias reaches the handler.

**Naming drift:** the prompt names `request_consultation`; the shipped tool is `manage_consultation` with `action=request`. This is discovery friction, not a dead loop (finding `VET-06`, Low).

## Registration / availability predicate

- `consultationToolEntries` declares exactly one entry (`tools/registry/consultation.ts:17-90`, order 92.6).
- Spread once into `TOOL_REGISTRY` at `tools/registry.ts:130`; uniqueness is enforced by `TOOL_BY_NAME` which throws on duplicates (`tools/registry.ts:432-441`). No shadow or placeholder registration exists.
- Not in `DRY_RUN_DOMAINS` (`tools/registry.ts:198-209`), not in `LIVESTOCK_ONLY_TOOLS` (`tools/registry.ts:485-495`), no `available`/`prerequisite` predicate, `placeholder !== true`. Therefore `providerVisibleTools()` (`tools/registry.ts:520-522`) and `exportToolSchemas()` (`tools/registry.ts:586-645`) publish it unconditionally in M/A/E.
- `installRegisteredToolNames(providerVisibleTools())` (`tools/registry.ts:444`) registers it for enabling-tool validation.

## Handler / engine mutation

- `tools/registry/consultation.ts:27-87` switches on `action`; `request` calls `requestConsultation(state, specialistId, topic, brief, state.clock)` (clock is engine-supplied, not caller-forged). `status` returns `Object.keys(SPECIALISTS)` plus the persisted request list.
- Engine: `engine/consultation.ts:183-275` validates and charges.

## Scheduler / Night caller

No scheduler call at booking; the 2-day reply is resolved by the Night finance composer (`engine/finance-system.ts:139`), traced in stage 3/4.

## Persisted state and invariants

- `ConsultationState.requests` on `extendedSystems?.consultations` (`engine/consultation.ts:138-148, 165-180`), canonically omitted when unused.
- `assertConsultationState` (`engine/state/invariants-extra.ts:1006-1044`) enforces the 24 cap, unique IDs, valid specialist/topic/suggestion, 1..365 arrival day, per-specialist ≤6, non-negative cost.

## Observation / alert

Discovery is also served by `manage_consultation action=status` (specialist list at `tools/registry/consultation.ts:69`) and by `consultationAlerts` folded into `buildObservation` (`engine/observe-views.ts:2147`, `engine/observe.ts:1669`).

## Ledger / NAV settlement

Booking posts 25,000¢ to `professional_fees` (`engine/consultation.ts:246-262`); see stage 5/9.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `SPECIALISTS` / `vet` profile | `src/farmbench/engine/consultation.ts:16-65` / `17-24` |
| `isSpecialistId` | `src/farmbench/engine/consultation.ts:71-73` |
| `SPECIALIST_TOPICS` / `vet: ['health']` | `src/farmbench/engine/consultation.ts:99-108` / `102` |
| `CONSULT_SUGGESTIONS` | `src/farmbench/engine/consultation.ts:111-117` |
| `consultationToolEntries` | `src/farmbench/tools/registry/consultation.ts:17-90` |
| `TOOL_REGISTRY` / `TOOL_BY_NAME` | `src/farmbench/tools/registry.ts:380-429` / `432-441` |
| `providerVisibleTools` / `exportToolSchemas` | `src/farmbench/tools/registry.ts:520-522` / `586-645` |
| `fallbackArgKeysFor` / recorded keys | `src/farmbench/tools/input-schema-fallbacks.ts:574-590` / `input-schema-fallbacks.json` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Exactly one registry entry; no duplicate/shadow | Pass | source-verified |
| Exposed | Provider-visible; exported schema admits all args/aliases | Pass | source-verified |
| Reachable | Correct domain/phase; no hidden opening-state gate | Pass | source-verified |
| Executed | Dispatcher validates/normalizes then calls real handler | Pass | source-verified |
| Observable | Specialist list via `status`; discussion docs drift on tool name | Pass (drift) | source-verified |
| Settled | Fee posts once at booking | Pass | source-verified |
| Repeatable | Deterministic catalog; no caller-supplied ID | Pass | source-verified |

## Regression scenarios

- **Positive:** `exportToolSchemas()` contains exactly one `manage_consultation` entry whose `inputSchema.properties` includes `action`, `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question`; a request with `specialist_id`, `subject`, `question` charges 25,000¢ and creates one record.
- **Negative:** registering a second entry named `manage_consultation` throws at module load; a request with `specialistId: 'not_a_vet'` returns `UNKNOWN_PRODUCT` with unchanged cash.

Runtime: **not re-probed**. See `VET-06` in `findings-and-fixes.md`.
