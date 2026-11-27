# Stage 8 — Interaction with fields, crops, machines and staff

**Verdict: not functional for the agronomist's advice effect.** The only path from an agronomist reply into field state is `sprayThresholdBlock`, which refuses `spray_field` on `seek_second_opinion`. The consult lookup is global (not field-scoped), so one reply blocks spraying on every field. Because the agronomist is always conflicted, this is an unconditional, non-expiring veto with no recovery. There is no `treat → spray_field`, `change_plan → record_crop_plan`, or `investigate → scout_field` mapping, and the agronomist stays distinct from vet/nutritionist.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Advice path reaches a real crop decision | `src/farmbench/tools/registry/field-work-resistance.ts:127-154` → `field-work.ts:126-135` (`spray_field`) | source-verified | Effective | Pass (gate only) |
| `treat` suggestion leads to gated `spray_field` | no consumer of `suggestion === 'treat'` anywhere; agronomist never emits `treat` (`consultation.ts:320-322`) | source-verified | Effective | Fail (AGRO-001/004) |
| `change_plan` → real plan update | `record_crop_plan` `field-work.ts:1209` exists but no link from consult suggestion | source-verified | Effective | Fail (AGRO-004) |
| `investigate` → scouting action | `scout_field` `field-work.ts:388` exists but no link from consult suggestion | source-verified | Effective | Fail (AGRO-004) |
| Only real tools change field state | `spray_field` via `createSprayWorkOrder` (`field-work.ts:132-134`), `fertilise_field` `:349`, `record_crop_plan` `:1209`; consult writes no field (`consultation.ts:282-345`) | source-verified | Effective | Pass |
| Sprayer capacity, pollinator and no-till gates remain enforced | `capacity.ts#capacityResourcesForState` (`scheduler.md:63-67`), `work-order-label-checks.ts` `BUFFER`/`PLANT_BACK` (`tool-domains.md:29`), `field-work.ts` no-till refusal (`:102-111`) | source-verified | Effective | Pass |
| Agronomist distinct from vet and nutritionist | `SPECIALISTS` `consultation.ts:16-65`, `SPECIALIST_TOPICS` `:99-108` (vet→health, nutritionist→nutrition, agronomist→crop) | source-verified | Exposed | Pass |
| Consult block is bounded/recoverable | no expiry/freshness on `cropConsult` (`field-work-resistance.ts:127-154`), only scouting has 45-day cap (`:10,:102`) | source-verified | Repeatable | Fail (AGRO-001) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` (book/status); affected real tools `spray_field` (`field-work.ts:117-137`, schema requires `fieldId`/`productId`/`rateLPerAc` via `REQUIRED_TOOL_ARGS` `registry.ts:267-271`), `fertilise_field` (`:349`), `record_crop_plan` (`:1209`), `scout_field` (`:388`).
- **Registration / availability predicate.** Consult always available M/A/E; spray tools domain `field_work`, phase `M/A/E`, capacity/operator gates at activation (`tools/registry.ts:498-517`; `scheduler/index.ts`).
- **Handler.** `spray_field.invoke` calls `sprayThresholdBlock(state, fieldId)` before `createSprayWorkOrder` (`field-work.ts:126-134`); the block reads only persisted state.
- **Engine mutation.** Consult reply writes no field (`consultation.ts:331-344`). Real agronomy changes happen only through work-order settlement (`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `crop-operations.md:43-45`).
- **Scheduler / Night caller.** Reply at Night (`finance-system.ts:139`); spray work executed by `createSchedulerSystem`/`runScheduler` (`scheduler.md:31-35`).
- **Persisted state + invariants.** Consult seam `invariants-extra.ts:1006-1044`; spray label/resistance gates `work-order-label-checks.ts`, `field-work-resistance.ts:19-22,155-167`; work-order invariants `scheduler/work-orders.ts`.
- **Observation / alert.** Spray block returns `BELOW_ACTION_THRESHOLD` with `enablingTool: 'manage_consultation'` (`field-work-resistance.ts:145-152`); this is the only next-tool disclosure tied to a suggestion (AGRO-004 for the other suggestions).
- **Ledger / NAV settlement.** Consult fee stage 9; any real spray posts fuel/wear/product through work-order settlement; no treatment is charged by the consult.
- **Exact source symbols / evidence class.** All `source-verified`; "advice and real interventions are distinct products" is the `committed-artifact` design stance (`lat.md/information-programs.md:53-55`).
- **Named cross-checks.** `sprayThresholdBlock` `field-work-resistance.ts:90`, `spray_field` `field-work.ts:120`, `record_crop_plan` `:1209`, `scout_field` `:388`, `SPECIALIST_TOPICS` `consultation.ts:99`.

## Gaps carried forward

- AGRO-001 (Critical): permanent, unrecoverable spray lockout from a paid consult.
- AGRO-004 (Medium): no enabling-tool mapping for the other suggestions.
