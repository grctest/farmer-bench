# Stage 9 — Interaction with the crop enterprise it serves

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Till → field mutation | `applyFieldOperationCompletion` till branch (`engine/crop-operations.ts:1878-2110`) | writes `residueKgHa`, `compaction`, `deepCompaction`, `rootingDepthCm`, `weedSeedbank`, `phosphorusStratification`, `lastTillage*` and optional `seedbed*` stamps | source-verified |
| Compaction relief | `compactionAfterPass` (`engine/soil-grading.ts:97`), `compactionRetention` | a dry pass reduces compaction; a saturated pass adds a wet base (`0.02 + weight`) and can net-increase at low starting compaction | source-verified |
| Residue incorporation | `residueRetention` (policy 0.5 conventional; 0.1 no-till) | a deeper/deeper-pass `seedbedQuality` reduces residue more; a worn plow leaves more | source-verified |
| Failed stand clearing | `if (field.cropStand?.stage === 'failed')` inside the till branch (`:1987-2020`) | removes `cropStand`, reduces residue by an extra 0.6, and records `lastTillage*`; the field is then plantable | source-verified |
| No-till refusal | `tillagePolicyFor` / `planTillEffect` | `no_till` field returns `TILLAGE_SYSTEM_CONFLICT` at order creation; enabling tool `set_tillage_system` | source-verified |
| Condition effect on soil | `machinePhysicsForOrder` → `conditionFactor` (plow condition) | a condition-60 plow uses `1 - conditionFactor` in `residueRetention` and `compactionRetention`; a 90 plow does more per pass | source-verified |
| Residue/compaction persistence | field state is part of `FarmState`; `tillagePolicySettlement` in `engine/agronomy.ts:1510-1560` consumes `settledTillage.residueKgHa` and `tillagePolicyFor` | persists across ticks and years | source-verified |
| Field history | `withFieldHistoryOncePerCropYear` used for cover crops (`crop-operations.ts:1544-1549`) | tillage has **no** `fieldHistory` row; only `lastTillageYearIndex/Day` state | source-verified |
| Observation | `buildObservation` → field decision projection (`observe-alerts.ts`) | publishes `residueKgHa`, `compaction`, `compactionProjection`, `tillageSystem`, `trafficable` and alerts | source-verified |

## End-to-end trace

1. **Exposed** — `start_work_order` (`till`), `activate_work_order`,
   `get_soil_report` and the observation field projection are the public
   surface; `plant` is the follow-up crop action.
2. **Reachable** — the opening field is plantable and has a stand/stand history.
   For a failed stand, the agent reads `field.cropStand.stage === 'failed'` from
   the observation, creates a till order (with depth/passes), activates it, and
   after completion the stand is cleared and a `plant` order is accepted.
3. **Executed** — the scheduler completes the till order and calls
   `applyFieldOperationCompletion`, which resolves the plow, computes
   `compactionAfterPass`, `tillagePolicyFor`, `tillPassQuality`,
   `seedbedQuality`, `conditionFactor`, and writes the canonical field state.
   The agronomy tick then settles residue/compaction trends for the next day.
4. **Effective** — a 20 cm / 2-pass till on a failed stand removes the stand,
   drops residue to ≈0.40 of its prior value (and another ×0.6 for the failed
   stand), lowers compaction, deepens rooting depth and raises seedbed quality;
   the follow-up plant order sees a prepared seedbed. A no-till field refuses
   the till order at creation rather than silently accepting it.
5. **Observable** — the field projection reports the new residue, compaction,
   compaction projection, `lastTillage*` and the soil report. The no-till
   rejection carries `enablingTool: set_tillage_system`.
6. **Settled** — every field write is part of the persisted state and the
   night/week invariants; there is no separate tillage ledger posting (fuel
   and wear are settled by the work-order and machinery paths).
7. **Repeatable** — the residue and compaction state survives the 365-day
   boundary; a second year's till reads the prior year's state.

## Notes and gaps

- **CH12-006 (Low)** — tillage does not append a `fieldHistory` record. The
  effective state (residue, compaction, `lastTillage*`) is persisted and
  observable, but a farmer cannot read a per-pass tillage history entry the way
  cover crops get `withFieldHistoryOncePerCropYear`. Proposed fix: add a
  bounded `fieldHistory` entry with `{operation: 'till', depthCm, passes,
  yearIndex, day}` in the till branch, keyed once per order.
- **CH12-005 (Low)** — the till branch has no per-order completion marker in
  state; the scheduler's `complete` status is the de facto once-guard. A direct
  replay of `applyFieldOperationCompletion` for the same order would re-apply
  residue/compaction/stand changes. Proposed fix: stamp a completion key on the
  order (or check `lastTillageOrderId === order.id`) before mutating.
- A tilled field with `plowRequiredNext: true` is cleared by the same till
  branch (the `clearedPlow` block), so the plow is the enabling implement for
  that carry flag.
