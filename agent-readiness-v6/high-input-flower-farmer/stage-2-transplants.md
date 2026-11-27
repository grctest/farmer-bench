# Stage 2 — Transplants (high-input premium flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `raise_transplants` and `plant_transplants`; `TRANSPLANT_CROPS` compatibility, batch dating/expiry, cell and capacity limits, one-time `useTransplantBatch` consumption, establishment bonus, and work-order activation rather than a helper silently planting.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`raise_transplants`, `plant_transplants`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `crop_id`/`batch_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Crop id validated against `TRANSPLANT_CROPS`. |
| Handler | `src/farmbench/engine/transplants.ts#raiseTransplants:105`, `#useTransplantBatch:190` | source-verified | Dated batches; one-time use. |
| Engine mutation | `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS:15-45`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394` | source-verified | Establishment bonus banked; work order settles. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | Work-order activation, not a silent helper. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Batch ids unique. |
| Observation | `src/farmbench/engine/transplants.ts#transplantAlerts:245`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Ready/expiry alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Cell cost posts cash. |

## Positive path

The generic transplant cycle is real and work-order-bound: `raiseTransplants:105` creates dated, capacity-bounded batches, `useTransplantBatch:190` consumes one batch once and banks the establishment bonus, `transplantAlerts:245` publishes readiness/expiry, and `applyCropWorkOrderCompletion:2394` settles planting through the scheduler rather than a silent helper.

## Negative / guard path

Premium flower plugs cannot be raised: `TRANSPLANT_CROPS:15-45` contains only pumpkin, dry_bean, potato and sugar_beet, with per-cell costs and establishment bonuses for those four. `raiseTransplants('flower')` has no profile; `useTransplantBatch` has no flower batch to consume. The establishment bonus and cell/capacity limits are unreachable by this persona.

## Findings

- **HF-02 (Critical):** add a flower profile to `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS:15` (crop id, days-to-ready, cell cost, establishment bonus) and keep `raiseTransplants:105`/`useTransplantBatch:190` callers in sync; see [findings-and-fixes.md](findings-and-fixes.md).
