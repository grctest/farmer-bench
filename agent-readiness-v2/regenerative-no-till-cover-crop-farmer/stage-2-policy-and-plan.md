# Stage 2 — Policy and plan

**Question:** do `set_tillage_system`, `record_crop_plan` and `cropPlanBudget` really change state, and is `field.tillageSystem` read by operation handlers?

## Intended behavior (design docs)

`lat.md/crops.md#Tillage strategy and field plans`: `TILLAGE_POLICIES` publishes per-system fuel, erosion, residue and compaction multipliers; `tillagePolicyFor` reads `tillageSystem` from `FieldState`; `applyFieldOperationCompletion` applies residue retention, scales fuel/wear and refuses a `till` order on a no-till field; budgets are recorded by `recordCropPlan` and priced by `cropPlanBudget`. `lat.md/runner-scripts.md#Whole-farm planning and budgeting` describes the related whole-farm plan as an advisory record.

## What works now (verified, seed 1)

- Policy table unchanged (`src/farmbench/engine/tillage-policy.ts:23-60`): conventional 1/1/0.5/1, reduced 0.7/0.7/0.65/0.9, strip_till 0.5/0.5/0.75/0.8, no_till 0/0.25/0.9/0.7, ridge 0.8/0.6/0.7/0.85 (fuel/erosion/residue/compaction). `isTillageSystem` is exact-match (`tillage-policy.ts:63-65`), so the wire value is `no_till`, not `no-till`.
- `set_tillage_system({ field_id:'F-001', tillageSystem:'no_till' })` → `OK`; probe readback showed `field.tillageSystem === 'no_till'` — a real mutation.
- **RN-7 main fix:** a new `tillagePolicySettlement` helper (`src/farmbench/engine/tillage-policy.ts:92-116`) settles residue and compaction **per tick**, and the agronomy pass calls it at `src/farmbench/engine/agronomy.ts:434`, writing residue at `:694,713-716` and compaction at `:732-739`, while the erosion multiplier is applied at `:695`. A no-till farmer now receives the documented residue/compaction/erosion benefits without posting a till pass. This directly closes v1 RN-7's core complaint.
- `record_crop_plan({ ... })` → `OK` and stores a bounded plan (`MAX_CROP_PLANS = 50`, `src/farmbench/engine/crop-plan.ts:33`) on `extendedSystems.cropPlans` (`:86-134`); the probe returned `budget.expectedMarginCents: 4160000` from the six caller numbers.
- A `till` order on a `no_till` field is refused with `TILLAGE_SYSTEM_CONFLICT` at work-order creation (`src/farmbench/tools/registry-work-orders.ts:178-184`); probe confirmed.

## What is broken / missing now

- **RN-7 residual (still-open):** the refusal is tool-layer only. `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:892+`) does not re-check the policy, only `no_till` is refused — a probe on a `strip_till` field accepted a `till` order (`start_work_order` → `OK`) — and the result data has no human-readable `reason`. `no_till.fuelMultiplier = 0` still means a till pass would be free if the tool gate is bypassed.
- **RN-9 (Medium, still-open):** `cropPlanBudget` (`src/farmbench/engine/crop-plan.ts:52-83`) is pure arithmetic on six caller-supplied numbers; the file header (`:1-8`) still says plans are records, not rules. The probe's `+4,160,000¢` "expected margin" sits against a real season loss of `−5.5M¢` (Stage 7). No standalone `cropPlanBudget` tool exists; it is only returned through `record_crop_plan` / `get_field_budget`. There is no invariant for `tillageSystem` in `src/farmbench/engine/state/invariants-extra.ts`.
- Cross-cutting: `record_farm_plan` forbids re-filing a plan for the year (`implementation-status.md` still-open list), so a mid-season pivot cannot re-baseline variance; low relevance to this persona's `cropPlanBudget`, but worth noting.
- **NEW RN-14 (High):** the per-tick agronomy pass still hard-codes `tillage: false` in phosphorus stratification (`agronomy.ts:682-687`); only residue/compaction/erosion were made policy-aware.

## Exact fixes

1. Add a second-line refusal in `applyFieldOperationCompletion` before a `till` effect runs, covering every policy that forbids full-width till, and add a `reason` string naming `set_tillage_system` to the tool-layer result (`registry-work-orders.ts:178-184`). Replace `fuelMultiplier: 0` with a small positive value or document it explicitly as "no pass expected".
2. Price `cropPlanBudget` from catalog input prices (`src/farmbench/catalog/products.ts`, `src/farmbench/catalog/economics.ts`) and a calibrated yield band, or label `expectedMarginCents` as caller-assumption-only in the tool result so an agent does not trust it. Add `assertTillageSystem` to `src/farmbench/engine/state/invariants-extra.ts`.
3. Allow `record_farm_plan` re-filing (or a `supersede` action) so variance can re-baseline after a pivot.
