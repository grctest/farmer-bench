# Findings and fixes — regenerative no-till / cover-crop farmer

Severity-ranked. Every finding: exact file/symbol fix + proposed positive and negative regression (proposed only — no tests were run in this audit). Evidence class source-verified unless noted.

## F22-02 — High — Switching a field to no-till with a pending `till` order bricks the Night invariant

- **Where**: `src/farmbench/tools/registry/field-work.ts` (`set_tillage_system` invoke, order 24.5), `src/farmbench/engine/state/invariants-extra.ts#assertTillageState` (line 1934), `src/farmbench/engine/tillage-policy.ts#assertTillageSystem`.
- **Defect**: booking refuses `till` on a forbidding field (`registry-work-orders.ts#createOperationWorkOrder` line 529), but nothing re-checks when the policy changes afterwards or when the order later completes. Book a till pass under conventional, call `set_tillage_system no_till`, let Night come with the order still pending (no machine/operator): `assertTillageState` throws `TypeError: NO_TILL_FORBIDS_TILL on <field>` inside `runTick`'s invariant scan — the season tick faults instead of returning a recoverable tool result. If a machine does run it, `applyFieldOperationCompletion` till branch applies residue/compaction effects without any policy check, silently violating the published no-till policy.
- **Fix**: in `set_tillage_system` invoke, before writing, scan `state.workOrders` for non-terminal orders on the field whose operation is in `TILLAGE_FORBIDDEN_OPERATIONS[system]`; if any exist return `{code:'TILLAGE_SYSTEM_CONFLICT', data:{fieldId, system, pendingOrderIds, enablingTool:'cancel_work_order'}}` with input state unchanged. Defense-in-depth: in `crop-operations.ts#applyFieldOperationCompletion` till branch, re-check `tillageSystemForbids` and, if forbidden, fail the order (no field mutation) via the scheduler's failed-order path with a notice.
- **Regression (positive)**: book `till` (conventional) → attempt `set_tillage_system no_till` → expect `TILLAGE_SYSTEM_CONFLICT`, state unchanged, policy still conventional; cancel order → retry succeeds; Night invariant passes.
- **Regression (negative)**: book `till`, set `no_till` via a direct state fixture bypassing the tool, force completion → expect order failed with notice, `residueKgHa`/`compaction` unchanged, no invariant throw at Night.

## F22-01 — Medium (residual) — `cropPlanLedgerVariance` miscounts realized cost and lot value

- **Where**: `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` (lines 253–288); tagging seam `withPostingFieldId` (same file) with only two callers in `crop-completion-harvest.ts` (stone/rock repairs).
- **Defect**: the prompt's historical memo-substring matching is fixed (now structured `postingFieldId`), but realized cost only sums postings carrying a structured `fieldId` — seed, fertilizer, amendment (`soil-amendments.ts#applySoilAmendment`), intercrop (`intercropping.ts#pay`), and scheduler fuel/wear postings are untagged, so a normal regenerative plan reports realized cost ≈ repairs only. Realized lot value sums every inventory lot of the plan crop on **all** fields. Variance readout is therefore materially misleading in both directions.
- **Fix**: (1) add optional `fieldId` to `postLedgerEntry` (`engine/ledger.ts`) and stamp it at field-cost seams: `applySoilAmendment`, `plantIntercrop`'s `pay`, `applyCropWorkOrderCompletion` cost postings, scheduler `postWorkOrderCosts`; (2) stamp harvested lots with their origin field (add `fieldId` to the lot record in `harvestToInventory` call site in `crop-completion-harvest.ts`); (3) filter both sums by `plan.fieldId`.
- **Regression (positive)**: plan on field A; apply compost + plant clover + harvest A only → `realizedCostCents` equals the sum of those tagged debits; `realizedLotValueCents` equals A's lot value only.
- **Regression (negative)**: identical crop harvested on field B in the same year → B's costs and lot value excluded from A's variance; a posting whose memo merely contains A's id string but whose structured `fieldId` is B is excluded.

## F22-03 — Medium — Joint whole-field cover + companion termination double-banks N and residue from one biomass pool

- **Where**: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` `terminate_cover` branch (lines 1530–1549) + `applyCoverTermination` (1357ff); `src/farmbench/engine/intercropping.ts#terminateIntercrop`.
- **Defect**: `plant_field cover_mix` + `plant_intercrop` are jointly reachable (`plantIntercrop` has no stand check). A `terminate_cover` completion banks catalog cover_mix N and +0.6×biomass residue, leaves `forageKgHa` intact, then calls `terminateIntercrop`, which banks the companion's full profile N and +0.6×the **same** biomass again. Related: the 5,000 ¢/ac soil-service credit posts at full value regardless of biomass fraction.
- **Fix**: in `applyCoverTermination`, consume the biomass pool it credits (write `forageKgHa: 0` when whole-field credit was posted) and give `terminateIntercrop` an options bag `{creditNutrients?: boolean}` used by the completion branch to stamp termination marks without a second N/residue posting when the whole-field credit already consumed the shared biomass; scale the soil-service credit by `biomassFraction` (or gate it at a minimum fraction) in the same branch.
- **Regression (positive)**: cover_mix stand + clover companion, terminate via work order → soil N increases by exactly one credit (cover_mix biomass-scaled), residue increases by 0.6×biomass once, service credit scaled by fraction; second termination attempt credits 0.
- **Regression (negative)**: companion-only field (no whole stand) via `terminate_cover` → profile N credited exactly once (existing behavior preserved); whole-stand-only field → no companion credit attempted.

## F22-04 — Medium — Intercrop biomass and N credit are instant and biomass-independent

- **Where**: `src/farmbench/engine/intercropping.ts#plantIntercrop` (line 198: `forageKgHa += profile.forageKgHa` at planting), `#terminateIntercrop` (line 453: full `profile.nitrogenCreditKgHa` regardless of standing biomass), `#grazeCoverCrop` (no age/biomass-growth gate beyond the 800 kg/ha floor).
- **Defect**: a companion planted today stands at full profile biomass today (clover 2,400 kg/ha), can be grazed the same day down to the 800 floor, and still banks the full 55 kg/ha N credit at day-30 termination. There is no nightly growth for the intercrop seam (growth exists only for the whole-field `cover_mix` stand in agronomy), so the "cover crop" never actually grows — it is minted and optionally harvested.
- **Fix**: start `forageKgHa` at 0 (or an establishment fraction) in `plantIntercrop`; accrue biomass in the agronomy tick for fields with an active intercrop (thermal-time curve mirroring `coverMixBiomassKgHa`, capped at profile `forageKgHa`); scale `terminateIntercrop` N by `min(1, biomassKgHa / profile.forageKgHa)` and refuse termination credit at zero biomass; require age ≥ some establishment minimum (or biomass > floor) in `grazeCoverCrop`.
- **Regression (positive)**: plant clover, advance 45 ticks with water → `forageKgHa` > 0 and ≤ profile cap; terminate at day 45 → N credit = profile × biomass fraction.
- **Regression (negative)**: plant today, graze today → refused (insufficient biomass/age) with enabling tool; plant, graze to floor, terminate at day 30 → N credit ≈ 0 beyond manure already returned.

## F22-05 — Medium — `get_amendment_status` reports lifetime N credit as if it were the current credit

- **Where**: `src/farmbench/tools/registry/soil-amendments.ts#get_amendment_status` invoke (line 71, `nitrogenCreditKgHa: amendmentNitrogenCredit(field, clock)`); settlement truth in `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`.
- **Defect**: compost's published credit is 18 kg/ha **amortized over 365×4 ticks** (~0.012 kg/ha/tick). The status tool reports `18` under the same field name an agent would read as available N, overstating immediate supply by three orders of magnitude per tick and inviting under-fertilization. Uptake/water factors in the same payload are correctly current-tick multipliers, making the N figure inconsistent within one response.
- **Fix**: in the status invoke, report `nitrogenCreditKgHaPerTick` from `amendmentNitrogenCreditPerTick(field, clock)` (import from `crop-nutrients.ts`, the settlement authority) plus `lifetimeCreditKgHa` (existing `amendmentNitrogenCredit`) and, if cheap, remaining ticks; keep the legacy key only if renamed/documented as lifetime.
- **Regression (positive)**: compost applied today → status shows per-tick ≈ 18/(365×4) and lifetime 18; after the window, both 0.
- **Regression (negative)**: biochar (0 N credit) → both keys 0 while uptake/water factors remain >1 — guards against conflating the channels.

## F22-06 — Medium — `record_crop_plan` surface drops `amend`/`tillageSystem`, defaults missing numbers to a zero plan, and reuses plan ids

- **Where**: `src/farmbench/tools/registry/field-work.ts` `record_crop_plan` invoke (lines 1688–1717); `src/farmbench/engine/crop-plan.ts#recordCropPlan` (id minting line 348, `plannedAcres` unchecked); no `REQUIRED_TOOL_ARGS` group in `src/farmbench/tools/registry.ts`.
- **Defect**: (a) handler forwards neither `amend` nor `tillageSystem` although the engine supports both — the amend-without-prior refusal is unreachable via the tool, and a second plan silently replaces the first (revision++) even without `amend`; (b) missing numeric args coerce to 0 and record an all-zero "plan" as `OK`; (c) `plannedAcres` may exceed the field's acres; (d) ids mint from `plans.length+1`, so repeated amends re-mint the same id that `supersedes` references.
- **Fix**: forward `amend` (aliases `amend`/`amendment`?) and `tillageSystem`/`tillage_system` in the handler; add `REQUIRED_TOOL_ARGS.record_crop_plan` groups (`fieldId`, `cropId`, `plannedAcres`, `targetYieldBuPerAcre`, `seedCostCentsPerAcre`, `fertilizerCostCentsPerAcre`, `chemicalCostCentsPerAcre`, `expectedPriceCentsPerBu`); in `recordCropPlan`, refuse replacement when `prior !== undefined && plan.amend !== true`, validate `plannedAcres ≤ field.acres`, and mint ids from a persisted monotonic counter on `CropPlanState`.
- **Regression (positive)**: complete args + `amend:true` twice → revisions 1, 2 with distinct ids and correct `supersedes` chain.
- **Regression (negative)**: missing `targetYieldBuPerAcre` → `VALIDATION_ERROR`, no plan recorded; second plan without `amend` → `PRECONDITION_FAILED`, first plan intact; `plannedAcres > field.acres` → `VALIDATION_ERROR`.

## F22-07 — Low — Regenerative mutation tools have no required-arg groups and provider schemas admit the entire argument vocabulary

- **Where**: `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (no entries for `set_tillage_system`, `plant_intercrop`, `apply_soil_amendment`, `terminate_intercrop`, `record_crop_plan`, `get_amendment_status`); committed artifact `docs/reference/tools/field-work-52.json` shows `plant_intercrop`'s provider schema carrying the full `ALL_TOOL_ARG_KEYS` property set.
- **Defect**: schemas admit every handler key (so documented calls pass), but also every other tool's keys, and empty calls pass boundary validation to reach handlers with empty-string defaults, surfacing as domain `UNKNOWN_FIELD`/`VALIDATION_ERROR` without naming the missing argument. Friction and misdiagnosis risk, not a settlement hole (handlers re-validate ids).
- **Fix**: add required groups mirroring handler reads (`set_tillage_system`: fieldId + tillageSystem/system; `plant_intercrop`: fieldId + companionId; `apply_soil_amendment`: fieldId + amendmentId; `terminate_intercrop`: fieldId); longer-term narrow generated properties per tool via hand schemas like `plant_field`'s `schemaWithExtraArgs`.
- **Regression (positive)**: documented camelCase and snake_case calls for each tool validate and execute as today.
- **Regression (negative)**: `{}` for each → `VALIDATION_ERROR` naming the missing group, state hash unchanged.

## F22-08 — Low — `terminate_intercrop` bound-work-order path returns `UNKNOWN_FIELD` for a known field

- **Where**: `src/farmbench/tools/registry/intercropping.ts` `terminate_intercrop` invoke (lines 95–129); `intercropping.ts#terminateIntercrop` returns `UNKNOWN_FIELD` when `intercrop === undefined` (line 434).
- **Defect**: with a bound `terminate_cover` order but no companion record, the handler falls through to `terminateIntercrop` and surfaces `UNKNOWN_FIELD` with no enabling tool — the field exists; the precondition that fails is "no companion seam", whose remedy is the already-bound work order.
- **Fix**: in the registry invoke, when `boundTerminate !== undefined && companionField === undefined`, return `{code:'PRECONDITION_FAILED', data:{fieldId, workOrderId: boundTerminate.id, enablingTool:'activate_work_order'}}` instead of calling the engine.
- **Regression (positive)**: whole-field cover_mix stand, bound terminate order, no companion → completing the order terminates the stand (existing path).
- **Regression (negative)**: direct `terminate_intercrop` in that state → `PRECONDITION_FAILED` naming the work order; no state change.

## F22-09 — Low — `plow` entries in `TILLAGE_FORBIDDEN_OPERATIONS` have no booking operation

- **Where**: `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` (lines 75–83); no `plow` in `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`.
- **Defect**: strip/no-till "forbid plow" and ridge "forbids plow" are unenforceable/dead at booking (the operation cannot be booked at all) yet are asserted by the Night invariant for any persisted order so named. Documentation-by-code drift: an agent reading the policy table expects a plow operation to exist and be refused.
- **Fix**: either remove the `plow` entries (keep `till`) or introduce a real `plow` operation end-to-end; preferred minimal fix is removal plus a comment, since `till` with depth/passes already covers the pass.
- **Regression (positive)**: no-till `till` booking still refused `TILLAGE_SYSTEM_CONFLICT` (F22-02 suite).
- **Regression (negative)**: booking `operation:'plow'` → unknown-operation validation error (unchanged), and a hand-built persisted `plow` order no longer trips `assertTillageState` for a reason booking could never produce — or, if the operation is added instead, it is refused at booking like `till`.
