# Findings and fixes

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Opening scenario: default seed-1 standard farm · Horizon: 365-day attempt.

All findings below were re-derived from current source. `historical` is used only where a prior finding id is carried forward; no prior report was used to establish current status.

## F19-01 — Pollination settlement at harvest — **Resolved (re-verified)**

**Evidence class:** `source-verified`.

The prior finding was that pollination was observed but not settled into harvest value. Re-verification at the current owners confirms:

- `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (line 224) calls `canonicalPollinationFactor` with on-farm `effectiveHives` plus `rentedHivesForField`, and is called from `applyCropWorkOrderCompletion` at line 1408.
- The zoned harvest path `src/farmbench/engine/crop-zone-commit.ts` calls `harvestPollinationValueFactor` at line 773.
- `harvestBeeHazardFactor` (bloom insecticide loss) is applied at `crop-completion-harvest.ts:1297` and `crop-zone-commit.ts:657`.
- The flowering status read in `src/farmbench/tools/registry/observability.ts` publishes `pollination.factor`, `hivesRequired`, `hivesEffective`, and a `pollinationDeficit` alert with `enablingTool: manage_bees`.

**Regression scenarios (for the recorded fix):**

- **Positive:** a flowering pollination-dependent crop with the required effective hives yields a higher harvest settlement than the same field with zero hives; the settlement reads the persisted hive count and seasonal weather, not caller labels.
- **Negative:** an agent-supplied pollination factor or hive count argument in the harvest/plant call is ignored; a root crop (`potato`, `sugar_beet`) is capped at 1 and never gets a pollination yield bump.

---

## F19-02 — Forage head-day budget alerts do not bind to actual herd consumption/ration state — **Open, Medium**

**Evidence class:** `source-verified` (prior id `historical`; current state re-verified).

**Problem.** `forageCoverDays` and the winter budget closure compute demand from static per-head allowances keyed only by `herd.speciesId`:

- `src/farmbench/engine/forage.ts#forageCoverDays` uses `herd.head * dailyForageAllowanceKgPerHead(herd.speciesId)`.
- `src/farmbench/engine/forage.ts#winterStoredForageDemand` uses `dailyWinterStoredForageRationKgPerHead(herd.speciesId)` and ignores the herd's actual ration, feed state, `evaluateRation` result and stored feed reserve.
- `forageAlerts` (`forage.ts:1830`) raises `forage:cover` only when `closure.emergencyFeedKg > 0`.

Consequences for the agent: a herd on a complete TMR or pasture (or a herd that is dry/not consuming winter hay) still produces a high-severity "stock is below the winter feed budget" alert; conversely, a herd whose actual ration is short can be under-reported. The alert is not actionable from the herd's real ration state.

**Fix (exact location).**

- `src/farmbench/engine/forage.ts#winterStoredForageDemand` and `#forageCoverDays`: derive daily hay/silage demand from the herd's persisted ration state instead of a species constant. Add a helper in `livestock-ration.ts` (for example `storedForageRationKgPerHead(herd, state)`) that reads the current `evaluateRation(speciesId, fedComponents, ageDays, mixedComponents)` result and the persisted feed reserve/consumption, and return the actual hay/silage kilograms per head-day. Use that helper in both functions. Add a boolean `usingStoredForage`/zero-demand path for herds on pasture or TMR with no hay/silage claim.
- `src/farmbench/engine/forage.ts#forageBudgetClosure` and `#forageAlerts`: base `emergencyFeedKg` and the `forage:cover` alert on this state-derived demand, and include the ration basis in the alert message/`budgetClosure.basis`.
- Do not add a caller knob for demand; the herd/ration state is the authority.

**Proposed regression scenarios.**

- **Positive:** a cattle herd with an incomplete winter hay/silage ration and stored hay below the target head-days raises `forage:cover`; after feeding a complete ration or moving the herd to pasture, the same stored stock no longer raises the alert.
- **Negative:** a herd fed a complete TMR or dry herd with no hay demand produces `emergencyFeedKg: 0` and no `forage:cover`; a caller-supplied budget number alone cannot fabricate demand or silence a real deficit.

**Why Medium.** It is a partial mechanic / inaccurate alert in the alternate cattle + crop loop; it does not stop baling, feeding, or manure return.

---

## F19-03 — No-argument plant order queues without attachment pairing, and `activate_work_order` cannot activate a queued order — **Open, High**

**Evidence class:** `runtime-probed` + `source-verified`.

**Observed behavior (seed 1, day 102 morning, `F-001`, canola):**

1. `plant_field` with `field_id`, `crop_id`, `seed_units` returned `QUEUED` with `queuedReason: "phase_capacity"` and `machineId: null`, `operatorId: null`.
2. `activate_work_order` with the order id returned `{ ok: true, code: "OK", data: { id: "WO-001", alreadyScheduled: true } }`.
3. After `advance_one_day` the order was still `queued` and `field.cropStand` remained `null` — the crop was never planted.

**Root cause 1 — auto-binding never pairs a power unit with a planter attachment.** `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` has explicit implement-pairing loops for `harvest` (header/lifter) and `spray`, but the general fallback only iterates bare machine ids without an `attachmentId`. An opening fleet contains both a tractor and a `planter_8row`, so no bare-machine candidate satisfies the plant capability gate; the function falls through and queues at lines 477–510.

**Root cause 2 — queued orders are treated as already scheduled.** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` has an `argRefusals` entry that returns `OK { alreadyScheduled: true }` when `order.status` is `active`, `queued`, or `reserved` (lines 223–237). Therefore the queued order cannot be forced to bind even when the agent supplies a correct power unit, attachment, and operator.

**Runtime workaround observed (diagnostic).** `plant_field` with `machine_id: row_crop_tractor_150`, `attachmentId: planter_8row`, and `operator: W-owner` returned `NO_CAPABLE_EQUIPMENT` yet left a **proposed** work order; a subsequent `activate_work_order` with the same three fields returned `OK` and activated the order (`configuredAttachmentId: planter_8row`, `powerUnitId: row_crop_tractor_150`, `status: "active"`). This is not a discoverable path from the tool contract.

**Fix (exact location).**

- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`: add a plant pairing branch mirroring the harvest branch. Iterate owned implements with `capabilities.includes('plant')` (typically `kind: "planter"` / `required_power_hp`), pair each with a free power unit whose catalog `power_hp` meets `required_power_hp`, and call `activateOperationWorkOrder` with `machineId: powerId`, `attachmentId: owned.machineId`, and a qualified operator. Return on the first `OK`/`QUEUED`.
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`: change the `queued` guard so a queued order is not reported as `alreadyScheduled`; allow the normal binding preflight to attempt activation, and only return `alreadyScheduled` for `active`/`reserved` (or return a distinct `QUEUED_ACTIVATABLE` code with the required binding hints). Keep `MACHINE_BUSY`/`OPERATOR_BUSY`/capability refusals intact.
- Add the runtime regression below as a test.

**Proposed regression scenarios.**

- **Positive:** with no machine/operator arguments, `plant_field` auto-binds the owned tractor + planter and returns an active order (or a queue that `activate_work_order` can bind); the planted stand appears after one work tick. `activate_work_order` with `machine_id`/`attachmentId`/`operator` on a queued plant order binds it.
- **Negative:** an incompatible implement is still refused with `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT` and the order is removed or stays proposed; a queued order whose fleet is genuinely busy remains queued and is not falsely marked active.

**Why High.** This blocks the primary crop enterprise's plant step from the advertised public surface (a core-loop step), though a non-obvious proposed-order workaround exists. It is not Critical because it does not corrupt state or mint money and the workaround can activate the order.

---

## F19-04 — On-farm `effectiveHives` is not scoped to the seam field — **Open, Low**

**Evidence class:** `source-verified`.

`manage_bees action=place` persists `apiarySeams` with `fieldId`, and the rented-colony path uses `rentedHivesForField` to scope rented hives. However, `src/farmbench/engine/bees.ts#effectiveHives` sums all live on-farm colonies and multiplies by each colony's `placementFactor` without reading the seam's `fieldId`; the agronomy flowering factor and harvest factor then use that farm-wide count for every field. On the one-field persona this is harmless, but on a multi-field farm a near-bloom placement boosts unrelated fields.

**Fix (exact location).** In `effectiveHives` (or a new `effectiveHivesForField` wrapper in `bees.ts`) accept an optional field id and filter colonies whose `apiarySeams[].fieldId` names a different field; update `agronomy.ts` (flowering path) and `crop-completion-harvest.ts#harvestPollinationValueFactor` to pass the current field id. Keep the no-seam fallback as yard-only/farm-wide for legacy runs.

**Proposed regression scenarios.**

- **Positive:** a near-bloom colony with a seam on `F-001` contributes its `placementFactor` to `F-001`'s `effectiveHives`, and not to a second field `F-002` with no seam.
- **Negative:** a colony with no seam still contributes at the yard factor as before; no caller-supplied factor can change the scoped count.

---

## Implementation status (2026-12-31)

All findings in scope are **Implemented and verified**; none is blocked.

### F19-01 — **Implemented and verified (resolved, re-verified)**

- **Severity:** historical (already resolved before this pass; re-checked).
- **Files and symbols:** `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (uses `effectiveHivesForField` + `rentedHivesForField`, capped at 1 for `potato`/`sugar_beet`), `src/farmbench/engine/crop-zone-commit.ts` (zoned harvest calls the same helper), `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`.
- **Test evidence:** `tests/unit/agent-readiness-v6-integrated-two-enterprise-farmer.test.ts` — "F19-01 harvest pollination settlement reads the shared hive factor" (hives raise the harvest factor above the bare baseline; potato stays exactly 1). The existing `tests/unit/engine/zoned-harvest-parity.test.ts` pollination baseline test also passes.
- **Intentional behavior change:** none.

### F19-02 — **Implemented and verified**

- **Severity:** Medium.
- **Files and symbols:**
  - `src/farmbench/engine/livestock-nutrition.ts#storedForageRationKgPerHead` (new; reads `herd.feedLot.components`, `evaluateRation`, `paddockId`, `feedReserveKg`, species winter table) plus `StoredForageRationHerd`/`StoredForageRationDemand`.
  - `src/farmbench/engine/forage.ts#winterStoredForageDemand`, `#forageCoverDays`, `#forageInventoryCoverDays`, `#forageBudgetClosure`, `#forageAlerts`; `ForageBudgetClosure.rationBasis` added and included in `basis` and the `forage:cover` alert message.
  - `lat.md/crops.md` updated to describe the ration-state demand.
- **Test evidence:** `tests/unit/agent-readiness-v6-integrated-two-enterprise-farmer.test.ts` — five F19-02 cases (incomplete stored-forage ration raises `forage:cover`; a ration missing stored forage reports the winter need; pasture/complete-TMR herds produce `emergencyFeedKg: 0` and no alert; a fed complete stored-forage ration keeps the hay claim; a caller budget target alone cannot fabricate demand). Existing `tests/unit/engine/forage.test.ts` and `tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` pass.
- **Probe evidence:** `probes/probe-19-v6-remediation.seed1.log` — `F19_02_STATE` (emergency 404 kg, alert message names ration basis) and `F19_02_PASTURE` (emergency 0, no alert).
- **Intentional behavior change:** stored-forage demand is now a herd-state claim: grazing pasture, a complete TMR (`tmr-ration`), a dry herd or a complete non-forage ration yields zero demand, an incomplete ration that omits forage reports the species winter requirement, and a persisted `feedReserveKg` offsets the uncovered demand. `forageCoverDays`/`forageInventoryCoverDays` share this ration-state demand.

### F19-03 — **Implemented and verified**

- **Severity:** High.
- **Files and symbols:**
  - `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` — plant pairing branch binds an owned `mount: "tractor"` `plant` implement (`planter_8row`) to a free power unit meeting `required_power_hp` and a qualified operator, then activates; otherwise queues.
  - `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` — `queued` is no longer in the `alreadyScheduled` guard (only `active`/`reserved` report it), so a queued order supplies machine + attachment + operator to bind.
  - `src/farmbench/engine/market-system.ts` — the per-phase day-keyed notices (`NOTICE-INPUT-MARKET`, `NOTICE-STORAGE`, `NOTICE-ELEVATOR-GRADING`, `NOTICE-DRYING-BIN`, `NOTICE-TX-FRICTION`, `NOTICE-AUTO-RESUME`, `NOTICE-WET-HOLDING`, `NOTICE-ELEVATOR`, `NOTICE-DRYING`, `NOTICE-CONTRACTOR`, `NOTICE-FORCE-MAJEURE`, `NOTICE-WET-LIMIT`, `NOTICE-SILO-HEATING`) now allocate through `uniqueNoticeId`, fixing a duplicate-notice state-invariant crash on `advance_one_day` after `order_input` that blocked the primary plant path.
- **Test evidence:** `tests/unit/agent-readiness-v6-integrated-two-enterprise-farmer.test.ts` — "plant_field auto-binds the owned tractor and planter" (active order, `row_crop_tractor_150`, `planter_8row`, `W-owner`) and "activate_work_order lifts a queued plant order instead of no-op" (queued order + explicit machine/attachment/operator becomes active).
- **Probe evidence:** `probes/probe-19-v6-remediation.seed1.log` — `F19_03_PLANT` returns `OK` with `status: "active"`, `machineId: "row_crop_tractor_150"`, `configuredAttachmentId: "planter_8row"`, `operatorId: "W-owner"`.
- **Intentional behavior change:** the no-argument plant path now reaches an active order instead of queueing; a queued order is promotable through `activate_work_order`; day-keyed market notices get unique ids per phase.

### F19-04 — **Implemented and verified**

- **Severity:** Low.
- **Files and symbols:**
  - `src/farmbench/engine/bees.ts#effectiveHives` (optional `fieldId` + seam list) and new `#effectiveHivesForField(state, fieldId, excludedColonyIds)`.
  - Callers updated to pass the field: `engine/agronomy.ts` (field + zone flowering), `engine/crop-completion-harvest.ts` (`harvestPollinationValueFactor`, `harvestBeeHazardFactor`), `engine/bees.ts` contract settlement, `tools/registry/observability.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/work-order-label-checks.ts`, `tools/livestock/registry-apiary-contracts.ts`.
- **Test evidence:** `tests/unit/agent-readiness-v6-integrated-two-enterprise-farmer.test.ts` — three F19-04 cases (seam on F-001 credits F-001 but not F-002; no-seam colony keeps the farm-wide credit; a no-field call keeps the original total).
- **Probe evidence:** `probes/probe-19-v6-remediation.seed1.log` — `F19_04` reports `{"f001":0.655,"f002":0}`.
- **Intentional behavior change:** a colony seamed to a specific field contributes only to that field; a no-seam colony keeps the legacy farm-wide fallback.
