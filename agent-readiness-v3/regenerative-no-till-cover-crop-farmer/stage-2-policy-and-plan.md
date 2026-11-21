# Stage 2 — Policy and plan

"Is the field's `tillageSystem` actually read by operation handlers, and is the recorded plan/budget meaningful?"

## Intended behavior

`lat.md/crops.md#Tillage strategy and field plans` says whole-field strategy and agent-authored plans are "additive to the existing per-pass physics and never decide field work for the agent": `TILLAGE_POLICIES` publishes per-system multipliers, `tillagePolicyFor` reads the optional `tillageSystem` from field state and defaults to legacy conventional, `applyFieldOperationCompletion` applies residue retention on `till` passes and scales fuel/wear, and "a `till` order on a no-till field is refused." Budgets are "priced only from caller-supplied assumptions" via `cropPlanBudget`. `lat.md/agent-readiness.md#Post-v2 remediation pass (current implemented state)` records that the per-tick settlement and farm-plan amendments landed.

## What works now (verified, seed 1)

- `set_tillage_system` is a real mutation: it validates with `isTillageSystem` and writes `field.tillageSystem` (`src/farmbench/tools/registry/field-work.ts:1156-1182`; `src/farmbench/engine/tillage-policy.ts:62-72`). Probe: returned `OK {"fieldId":"F-001","system":"no_till"}` and `field.tillageSystem === 'no_till'`.
- The policy is genuinely read by the per-tick handler: `agronomy.ts` calls `tillagePolicySettlement(field)` (`:459`), writes the settled residue (`:741-744`) and scales erosion by `tillagePolicyFor(field).erosionMultiplier` (`:717-724`), while `tillage-policy.ts:92-116` slows residue decay and eases compaction by policy. This closes v1 RN-7's main "benefits require a till pass" gap.
- `no_till.fuelMultiplier` is now `0.05` (not `0`), so a bypassed till pass is not free (`src/farmbench/engine/tillage-policy.ts:46-52`) — closes the v2 fuel residual.
- `record_crop_plan` stores a bounded plan and stamps `tillageSystem` from the live field at record time; `cropPlanBudget` is returned in the tool result (`src/farmbench/tools/registry/field-work.ts:1240-1275`; `src/farmbench/engine/crop-plan.ts:127-181`). Probe: plan recorded with `tillageSystem: 'no_till'` and a budget object.
- `cropPlanBudget` is now explicitly labelled `assumptionOnly: true`, `basis: 'agent assumptions'`, and optionally reports `priceVsReferencePct` / `yieldVsReferencePct` against a supplied reference (`src/farmbench/engine/crop-plan.ts:43-54,76-124`). This is honest disclosure (partial RN-9 fix).
- Plan re-filing now supersedes: `recordCropPlan` filters prior plans for the same field/year before appending (`:155-159`), and `record_farm_plan` accepts `amend: true` with a `supersedes` link (`src/farmbench/tools/registry/farm-plan.ts:22-59`; `src/farmbench/engine/farm-plan.ts:110-142`). The cross-cutting "cannot re-baseline" finding is closed.

## What is broken / missing now

- **RN-9 residual (Medium):** `cropPlanBudget` is still pure arithmetic over six caller numbers with no catalog price or calibrated yield band (`src/farmbench/engine/crop-plan.ts:80-123`). The probe's `expectedMarginCents` is optimistic caller arithmetic; the real seed-1 season loses ~$56k. The tool is bookkeeping, not a projection an agent can trust for go/no-go.
- **RN-7 residual (High impact on the prompt's explicit check):** the till/no-till refusal is **tool-layer only** (`src/farmbench/tools/registry-work-orders.ts:184-190`), is keyed to `no_till` string-exactly, and has no human-readable `reason` — only `code: 'TILLAGE_SYSTEM_CONFLICT'` plus `data: { fieldId, tillageSystem }`. A `strip_till` field accepts a till order. `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:888`) has no engine-level recheck, so a work order injected below the tool layer bypasses the refusal. See stage 5 for the probe.
- `phosphorusStratification` still passes `tillage: false` unconditionally in the per-tick pass (`src/farmbench/engine/agronomy.ts:710-716`), so stratification does not respond to the chosen policy (v2 RN-7 residual).
- There is no `assertTillageSystem` invariant in `src/farmbench/engine/state/invariants-extra.ts` (it validates amendments and intercrop at `:316-365` but not `tillageSystem`), so an invalid policy value is not caught at the state layer.
- **RNV-3 (Low):** the `set_tillage_system` description still says the policy "shapes residue, compaction and erosion on later till passes" (`field-work.ts:1160-1161`), but benefits now settle per tick — stale tool documentation.

## Exact fixes

1. In `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:888`), add an engine-level recheck: if `order.operation === 'till'` and the field's policy forbids full-width tillage, return state unchanged with a `TILLAGE_SYSTEM_CONFLICT` notice. Make the refusal predicate policy-driven (`policy.residueRetention >= 1` or an explicit `forbidsFullWidthTill` flag) rather than `=== 'no_till'`.
2. Extend the tool-layer check at `src/farmbench/tools/registry-work-orders.ts:184-190` to the same predicate and add `data.reason`, e.g. `'till is disabled under the no_till policy; residue and compaction already settle each tick'`.
3. Pass `tillage: field.tillageSystem !== 'no_till'` (or derive from policy) into `updatePhosphorusStratification` at `src/farmbench/engine/agronomy.ts:710-716`.
4. Add `assertTillageSystem` to `src/farmbench/engine/state/invariants-extra.ts` and call it from the field validation pass.
5. Relabel `cropPlanBudget` output as a "what-if" (already `assumptionOnly`) and, optionally, price it from catalog input prices + a calibrated yield band; update the `set_tillage_system` description to "settles residue, compaction and erosion each tick, and on later till passes."
