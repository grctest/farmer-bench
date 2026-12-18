# Stage 1 — Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Cutter specialty published | `WORKER_SPECIALTIES.flower_cutter` (`src/farmbench/engine/workforce.ts:39-46`, minSkill 0.6); duplicated as `FLOWER_CUT_SPECIALTY` (`src/farmbench/engine/labor.ts:13-17`) | source-verified |
| Specialty assignable by a tool | `manage_workforce` action `specialty` → `setWorkerSpecialty` → `isWorkerSpecialtyId` (`src/farmbench/tools/registry/workforce.ts:33-42`; `src/farmbench/engine/workforce.ts:990-1011`, `:51-53`) | source-verified |
| Hiring authority, single spelling | `hireWorker`, `hireMarketCandidate` in `src/farmbench/engine/labour-management.ts:22,711` (British spelling); **no** `labor-management.ts` exists | source-verified |
| Hiring tool exposed once | `hire_worker` at `src/farmbench/tools/registry/labor.ts:314` (domain `labor`); `manage_workforce` wraps the same handler (`registry/workforce.ts:53-90`) | source-verified |
| PPE / filing / payroll tools exposed once | `buy_ppe`, `file_labour_compliance`, `get_labour_compliance_status` (`src/farmbench/tools/registry/compliance.ts:930,961,991`); `pay_payroll` (`registry/labor-payroll.ts:19`) | source-verified |
| Harvest binding tool exposed once | `harvest_field` (`src/farmbench/tools/registry/field-work.ts:646-694`, phase `*`, schema admits `machine_id`/`operator`/`headerId`); `activate_work_order` (`registry/scheduler.ts:388`) | source-verified |
| Registry uniqueness / provider visibility | `TOOL_REGISTRY` built at `src/farmbench/tools/registry.ts:844-905`; duplicate names throw at `:908-917`; `providerVisibleTools` filters `placeholder`/`agentSafe` at `:962-969`; `exportToolSchemas` at `:1157` | source-verified |
| Flower-cut chore kind NOT exposed | `TASK_KINDS` (`src/farmbench/engine/state/foundation-seams.ts:79-96`) omits `flower_cut`, although `TASK_KIND_SPECS.flower_cut` exists (`task-assignments.ts:158-163`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce{action:'specialty'|'hire', specialty?, workerId?}`, `hire_worker{workerId?, role?, hourlyWageCents?}`, `harvest_field{fieldId, machine_id?, operator?, headerId, ...}`, `buy_ppe{ppeId, quantity}`, `file_labour_compliance{filingId, ...}`, `pay_payroll{}`. `harvest_field` admits an `operator` argument, but that operator is qualified against operation `harvest` (see stage 2), not against `flower_cutter`.
- **Registration and availability predicate:** all tools are registered with domain `labor`/`field_work`/`scheduler`/`compliance`, phase `M/A/E` or `*`; `availableToolsForState` (`registry.ts:1054`) gates by domain/phase and run config. No flower-specific tool is gated behind hidden state.
- **Handler:** `manage_workforce` → `setWorkerSpecialty`; `harvest_field` → `createHarvestWorkOrder` (`registry-work-order-harvest.ts:233`).
- **Engine mutation:** specialty is persisted onto the `workerSeams` seam (`upsertWorkerSeam`); skills/wage/fatigue/certs/PPE live on `WorkerState` (`labor.ts:80-131`) and the labour-compliance seam.
- **Scheduler/Night caller:** not applicable at exposure; the qualification gate is consumed at dispatch (stage 2) and the seam at Night (stage 6).
- **Persisted state and invariants:** worker seams are validated by foundation/standing-duty invariants; no flower-specific exposure seam exists.
- **Observation/alert:** `manage_workforce` `status`/`gaps` and `get_observation.readiness.crew` publish the specialty (`observe.ts:1789-1790`, `observe-views.ts:4744-4746`).
- **Ledger/NAV settlement:** hiring posts a one-time cost via the pricing handler; no exposure-time posting.
- **Exact source symbol / class:** `workforce.ts#WORKER_SPECIALTIES`, `labor.ts#FLOWER_CUT_SPECIALTY`, `registry/workforce.ts#workforceToolEntries`, `registry.ts#TOOL_REGISTRY` — all **source-verified**.

## Assessment

**Pass**, with one Low advertising gap (FLC-06): the specialty constant and the registering tools exist exactly once and are provider-visible; `flower_cutter` is accepted by `setWorkerSpecialty` but is not named in the `manage_workforce` description, and `flower_cut` is not an assignable `TASK_KINDS` value. No runtime probe was performed.
