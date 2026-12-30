# Stage 2 — Treatment discipline

## Scope

`manage_livestock action=treat`; verify product/species rules, dose and route validation, veterinarian-script requirements, per-head versus whole-herd scope, minimum withdrawal, overdose extension, and persistent treatment IDs.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `treat` is in `HUSBANDRY_ACTION_HANDLERS` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`), reachable through `manage_livestock`. |
| Reachable | Pass (source-verified) | `manage_livestock` is admitted; handler resolves a herd by `herdId`; no hidden prerequisite beyond a live herd. |
| Executed | Pass (source-verified) | Handler validates, records a `TreatmentRecord`, sets per-animal withdrawal days, updates precision history. |
| Effective | Partial (source-verified) | On-label products enforce species, dose, route, duration, minimum withdrawal and overdose extension; an unlisted product can carry a caller-chosen withdrawal including zero (F-04). |
| Observable | Pass (source-verified) | Response returns `treatmentId`, `withdrawalTicks`, `doseAssessment`, precision note, scope; sale gate + `get_herd_status`/`get_food_safety_status` expose countdown. |
| Settled/durable | Pass (source-verified) | `treatments[]` and `treatmentPrecision[]` persist; sale gate reads persisted records. |
| Repeatable | Partial (source-verified) | Duplicate treatment id on same herd/tick (F-05). |

## Complete trace

1. **Public tool/schema — `manage_livestock action=treat`**: `manage_livestock` is registered once in `livestockToolEntries`; provider schema is generated from `fallbackArgKeysFor` with `V6_MANAGE_LIVESTOCK_ACTION_KEYS`. Handler reads `product`/`productId`, `doseMlPerHead`/`dose_ml_per_head`, `doseMgPerKg`/`dose_mg_per_kg`, `route`, `withdrawalNote`, `durationDays`/`duration_days`, `withdrawalTicks`, `weightKg`, `animalIds`/`animal_ids`, `scope`, `cohortId`, `tag`. Caller `vetScriptId`/`vet_script_id` is echoed in `ignoredArgs` and never trusted.
2. **Availability predicate:** `availableToolsForState` admits `manage_livestock` through the livestock domain (`hasDomain`), phase-gated by the tool's `phase`.
3. **Handler** (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`): resolves a persisted vet script with `vetScriptFor(state, herd.id, 'vet_visit')`, calls `assessTreatmentPrecision(...)`, rejects `!precision.allowed` (e.g. `PRODUCT_SPECIES_MISMATCH`, `VET_SCRIPT_REQUIRED`), enforces `WITHDRAWAL_TOO_SHORT` vs `labelWithdrawalTicks`, computes `withdrawalTicks = max(requested, precision.withdrawalTicks)`, validates `parseAnimalScope` and the 100-head cap, then calls `recordTreatment`.
4. **Engine mutation** (`src/farmbench/engine/livestock-health.ts#recordTreatment`): builds `TreatmentRecord { id, groupId, product, startedTick, withdrawalTicks, animalIds? }`; sets `healthStatus: 'treated'` with `withdrawalUntilDay/Year` on named individuals; appends to `herd.treatments`, replaces the `treatmentPrecision` row for that treatment id (cap 16), clears mastitis on a curing dose.
5. **Scheduler/Night caller:** `advanceHerdForTick` derives clinical sickness and ticks read `withdrawalTicksRemaining`; no separate Night expiry writer is needed because withdrawal is a pure clock comparison.
6. **Persisted state and invariants:** `herd.treatments[]` (`src/farmbench/engine/state/herd-state.ts#HerdState`) and `treatmentPrecision[]`; validated by the herd/invariant hub (`assertStateInvariants`). Withdrawal math is `max(0, startedTick + withdrawalTicks - currentTick)` (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`).
7. **Observation/alert:** `get_food_safety_status` returns per-herd `withdrawal.treatments[]` with `ticksRemaining`; `get_herd_status` returns withdrawal + alert; `buildObservation` herd detail uses `herdWithdrawalClocks`.
8. **Ledger/NAV settlement:** no direct cash at treatment; dose/route failures do not post cash.
9. **Evidence class:** source-verified.

## Source-verified rules

- **Product/species:** `TREATMENT_PRODUCT_RULES` (`livestock-husbandry.ts`) lists six products with allowed species; wrong species → `PRODUCT_SPECIES_MISMATCH` (non-destructive).
- **Dose/route:** `doseMlPerHead` below min → `UNDERDOSE_RISK`, above max → `OVERDOSE_RISK` with 1.5× withdrawal; `doseMgPerKg` outside 1–15 band likewise; route mismatch → `ROUTE_MISMATCH`; `durationDays < 3` → `DURATION_SHORT`.
- **Vet script:** `RESTRICTED_PRODUCTS` (`controlled-sedative`) requires a persisted, matching, unexpired script (`treatmentVetScriptFor`); state-supplied path fails closed `VET_SCRIPT_REQUIRED`.
- **Minimum withdrawal:** for a listed product, `requestedWithdrawal < labelWithdrawalTicks` → `WITHDRAWAL_TOO_SHORT`; over-dose raises `labelWithdrawalTicks` to `ceil(default * 1.5)`.
- **Scope:** whole-herd by default; `animalIds[]` (≤100, no duplicates) or `cohortId`/`tag` via `parseAnimalScope`.

## Defects

- **F-04 (Medium):** `assessTreatmentPrecision` returns `allowed: true, code: 'TREATMENT_OK'` for an unlisted product, with `withdrawalTicks = requestedWithdrawalTicks ?? 48`. In `treatLivestock`, `labelRule` is undefined so `labelWithdrawalTicks = 0`, and `withdrawalTicks = Math.max(requestedWithdrawal, precision.withdrawalTicks)` can be `0` when the caller passes `withdrawalTicks: 0`. A treatment can therefore be recorded with no withdrawal for an arbitrary product name.
- **F-05 (Low):** `recordTreatment` derives `TRT-${groupId}-${startedTick}` with only an optional `idSuffix` that `treatLivestock` and the parasite handler do not pass. Two different products treated on the same herd in the same tick share one treatment id; `treatmentPrecision` is keyed by `treatmentId` and `.filter(... !== record.id)` overwrites the earlier row and `blockingTreatmentId` becomes ambiguous.

## Stage verdict

**Partially functional.** On-label treatment discipline is real and enforced; unlisted-product withdrawal and treatment-id uniqueness are the gaps.

