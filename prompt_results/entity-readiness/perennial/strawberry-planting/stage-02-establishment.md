# Stage 2 — Establishment and block creation

**Result: fully functional.** Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Public tool / action / schema.** `establish_perennial_block`, order 146.6, domain `field_work`, phase `M/A/E` (`tools/registry/perennial-blocks.ts:139–238`). Hand-written closed `inputSchema` (`additionalProperties: false`) with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`, and `allOf[anyOf]` required alternatives. `registry.ts#REQUIRED_TOOL_ARGS.establish_perennial_block` (588–592) mirrors the three alternatives for generated-schema validation.
- **Registration / availability.** Single entry in `perennialBlockToolEntries`; no `available`/`prerequisite` predicate. Handler validates `isPerennialCropId(cropId) && isTrainingSystem(trainingSystem)` before any gate (210–220) and returns `UNKNOWN_PRODUCT` with `validKinds`/`trainingSystems` otherwise.
- **Capacity gate.** `perennialCapacityGate(state, 'establish')` (42–64) charges 4 owner hours (`PERENNIAL_OWNER_HOURS.establish`, 31–33) against `OWNER_OPERATOR_BANDS.maxHoursPerDay` using the persisted `workedHoursToday` seam; refusal is `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day`. Success calls `chargePerennialHours` (66–87). Absent wellbeing seam → advisory (no cap), disclosed by `ownerHourGateDisclosure`.
- **Handler → engine mutation.** `establishBlock` (`engine/perennial-blocks.ts:398–509`): unknown field → `UNKNOWN_FIELD` (407); unknown profile/system → `UNKNOWN_PRODUCT` (409–411); existing block or same-year harvest/removal → `PRECONDITION_FAILED` (412–423); fish pond / annual stand / `enterpriseUse` / `energyUse` → `FIELD_OCCUPIED` (424–434); cash < `perennialBlockValueCents` → `INSUFFICIENT_FUNDS` (435–438). On success it writes `perennialBlock = {cropId, trainingSystem, establishedYearIndex, establishedDay, cropLoadPct: targetCropLoadPct, yieldHistory: []}` (447–466), applies successor disease pressure from `orchardReplantSuccessorPressure` (442–464), posts one balanced `equipment` debit / `cash` credit (467–479), appends structure `PERENNIAL-<fieldId>` at `condition: 100`, `capacity: acres`, `resaleValueCents: perennialBlockValueCents(...)` (480–487), and recomputes `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (495–498).
- **Cost formula.** `perennialBlockValueCents` (279–292) = `max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`, with `costFactor` from `TRAINING_SYSTEM_FACTORS` (242–252). For `open_center` on 40 ac: 24,000,000¢.
- **Scheduler / Night caller.** None for establishment: it is a synchronous, owner-hour-capped action (not a work order). Night `structuresWearNight` (`engine/finance/structure-wear-night.ts:15–33`) subsequently decrements the structure's condition monthly through `machinery.ts#applyStructureConditionWrite` (540–552).
- **Persisted state / invariants.** Block seam validated by `invariants-extra.ts:530–547`; structure participates in `assertLedgerBalanced` and `assertStateInvariants`; field id `F-001` canonical 40 ac (`engine/scenario.ts:707–710`).
- **Observation.** Result data carries `fieldId`, `costCents`, `navAssetId`; `get_perennial_status` (tools/registry/perennial-blocks.ts:610–705) reports age, training factors, salvage and payback; `buildObservation` surfaces block view via `observability.ts:578–581` and `observe-views.ts`.
- **Settlement.** Double-entry cash reduction once; NAV picks up the new structure in `scoring.ts#collectRawSums` (790–796).

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | One registration, correct phase/domain, provider-visible, closed schema admits all aliases. |
| Reachable | ✓ | No hidden predicate; only cash, free field and owner-hour capacity are required, all state-derived. |
| Executed | ✓ | `establishBlock` invoked with `state.clock`; dispatcher validates and commits only success states. |
| Effective | ✓ | Block + structure + ledger + cash all mutate together; cost factor changes cash and resale basis. |
| Observable / recoverable | ✓ | Specific codes (`FIELD_OCCUPIED`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`, `OWNER_HOURS_EXCEEDED`); no mutation on rejection. |
| Settled / durable | ✓ | Ledger balanced once; cash recomputed from ledger; block/structure survive tick and year boundary (invariants). |
| Repeatable / economical | ✓ | Second establishment returns `PRECONDITION_FAILED`; same-year re-establish after harvest/removal blocked by field-level markers (415–423). Economics provisional (stage 12). |

**Failure/rollback note.** Rejection paths return the original `state` (or no state) from the handler; the dispatcher commits only successful envelopes (`dispatcher.ts#invokeToolCore`), so a failed establishment mints no structure, ledger entry or lot.
