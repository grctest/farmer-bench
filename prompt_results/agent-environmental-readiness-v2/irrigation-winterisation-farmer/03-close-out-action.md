# 03 — Close-out action: `winterise_irrigation`, `manage_water_ops winterise`, `servicePivot`

**Verdict: works on the direct path; the machine-activated path can strand the fee (F-02), and
`servicePivot` can create the liability it is meant to prevent (F-03).**

The prompt's stage was written around `servicePivot`. The current tree exposes a **separate
priced close-out authority** (`winterise_irrigation` and `manage_water_ops action:winterise`),
while `servicePivot` explicitly only restores pivot uniformity.

## Wire-up

| Route | Anchor | Behaviour |
|---|---|---|
| `winterise_irrigation` tool | `src/farmbench/tools/registry/field-work.ts:471` | invokes `createWinteriseIrrigationWorkOrder` (order 15.15, phase M/A/E) |
| `manage_water_ops action:winterise` | `src/farmbench/tools/registry/water-operations.ts:256` | defaults the target from `winteriseTargetFieldId`, then delegates to the same authority |
| `servicePivot` | `src/farmbench/engine/water-operations.ts:683` | uniformity only: `PIVOT_SERVICE_GAIN = 8`, cost 6,000 c; **never stamps winterisation** |
| Completion | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` (line 1232 via `crop-completion.ts:1777`) | stamps `winterisedYearIndex` and `winterisedDay` |
| Cost | `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (line 2601) | one ledger entry `utilities` debit 6,000 c / `cash` credit 6,000 c |

`createWinteriseIrrigationWorkOrder` also:
- refuses a field without `hasIrrigationSystem` with `NO_IRRIGATION_SYSTEM`;
- returns `ALREADY_CONTAINED` (`rejectionCode: ALREADY_WINTERISED`) when already stamped, and
  `ALREADY_CONTAINED` (`rejectionCode: ALREADY_BOOKED`) when a non-terminal winterise order
  already exists (prevents double charging);
- refuses with `INSUFFICIENT_FUNDS` when `cashCents < WINTERISATION_COST_CENTS` (6,000 c).

## Runtime evidence (seed 1)

`closeOut` in `probes/probe-winterisation.seed1.out` — day 275:

```json
"code": "OK",
"cashDelta": 6000,
"newPostings": 1,
"lastPosting": {
  "memo": "Winterise irrigation: F-001",
  "entries": [
    { "accountId": "utilities", "direction": "debit", "amountCents": 6000 },
    { "accountId": "cash", "direction": "credit", "amountCents": 6000 }
  ]
},
"fieldStamp": { "winterisedYearIndex": 0, "winterisedDay": 275 },
"secondCall": { "code": "ALREADY_CONTAINED", "data": { "rejectionCode": "ALREADY_WINTERISED" } }
```

- `manage_water_ops action:winterise` returns `OK` and stamps the field at the same 6,000 c.
- `manage_water_ops action:pivot` at day 285 returns `OK`, charges 6,000 c, raises
  `uniformityPct` to 95, and leaves `winterisedDay: null` with the
  `winterisation_overdue:pivot_service_does_not_winterise` warning and
  `enablingTool: winterise_irrigation`.
- A late `winterise_irrigation` at day 285 returns `OK` with
  `warnings: ["winterisation_overdue:complete_before_the_next_freeze"]` and protects the next
  cold night (`lateWinterise.noticesAfterNight: 0`).

## What works

- The close-out is genuinely priced and settles through the double-entry ledger, once per crop
  year, with an immediate state mutation (`winterisedYearIndex`/`winterisedDay`) that the Night
  burst check reads.
- `manage_water_ops` and `winterise_irrigation` share one authority, so the two routes cannot
  disagree on price or state.
- `servicePivot` is honest: it no longer claims to winterise, and past the deadline its result
  points at `winterise_irrigation`.

## What is broken

**F-02 (Medium) — machine-activated close-out charges then strands the order.**
`createWinteriseIrrigationWorkOrder` posts the 6,000 c ledger entry *before* resolving
activation, and calls `maybeActivateCropWorkOrder(input, undefined, paid, ...)` with
`context === undefined` (`registry-work-orders.ts:2735`); the `winterise_irrigation` tool also
drops context (`field-work.ts:471`). Runtime probe with the starting tractor:

```
invokeTool('winterise_irrigation', { fieldId:'F-001', machineId:'row_crop_tractor_150', operatorId:'W-owner' })
→ code OK, order status 'active', cash -6000, field winterisedDay null
after one Night:
→ order status 'paused_operator', pausedReason 'IMPLEMENT_INCOMPATIBLE:machine lacks winterise_irrigation capability'
→ field still not winterised; retry returns ALREADY_CONTAINED (ALREADY_BOOKED) and charges 0
```

The capability gate would have refused this machine if `context` had reached
`machineCapabilityVerdict`; because it is dropped, the capability check only runs in the
scheduler, after the fee is posted. Only the catalog `irrigation_pivot` carries the
`winterise_irrigation` capability (`src/farmbench/catalog/data/equipment.json:545`, 12,000,000 c,
not owned at start).

**F-03 (Medium) — `servicePivot` on a home-yard dryland field manufactures a system.**
`src/farmbench/engine/water-operations.ts#servicePivot` checks
`hasIrrigationSystem(...) || parcelSupportsIrrigation(field.parcelFeatures)` (line 693–702).
`parcelSupportsIrrigation` is true for `home_yard`, so a dryland `F-001` (no water right, no
pivot) passes, is charged 6,000 c, and gets `pivotUniformityPct = 95` — `hasIrrigationSystem`
then returns `true` and the field becomes subject to the day-280 deadline and the 65,000 c burst
(`runtime-probed`, ad-hoc dispatcher check, seed 1: before `false` → after `true`, `pivot 95`). The comment
directly above the guard says this is exactly what the guard is meant to prevent.

**F-06 (Low) — response reports a proposed order for a completed job.**
The immediate (no machine) `winterise_irrigation` response builds its `data` from `paid.data`,
i.e. the originally created `proposed` order, while the persisted work-order record is replaced
by `completedOrder` (`status: complete`, `progressPct: 100`). Runtime:
response `"status": "proposed", "completed": true`; `state.workOrders[0]` is
`{ status: "complete", progress: 100 }`.

**F-05 (Medium) — `manage_water_ops` closed schema omits camelCase argument keys.**
`src/farmbench/tools/registry/water-operations.ts#waterOpsInputSchema` spreads
`schemaWithExtraArgs('manage_water_ops', 'water', ...)`, whose shared extra-arg set exposes only
`field_id` / `machine_id`, then adds `action` / `verb`. `fieldId` and `machineId` are absent
from `properties` (runtime schema inspected). Runtime `stringArgAny` still honours both cases
(`fieldId: 'NOPE'` → `UNKNOWN_FIELD`), so the impact is a red unit test
(`tests/unit/water-fixes-winterisation.test.ts`, 4 pass / 1 fail) and an advertised surface that
does not match the tool descriptions used elsewhere.

## How to fix

1. **F-02** — thread `context` into `createWinteriseIrrigationWorkOrder(state, args, context)`
   from both `field-work.ts:471` and `water-operations.ts:256`; pass that context to
   `maybeActivateCropWorkOrder` at line 2735; and move the ledger posting **after** the
   capability/runnable check so an `IMPLEMENT_INCOMPATIBLE` refusal charges 0 and does not leave
   a terminal-less order. Alternatively refund the 6,000 c when activation returns an
   incompatible machine.
2. **F-03** — delete the
   `|| (field.parcelFeatures !== undefined && parcelSupportsIrrigation(field.parcelFeatures))`
   clause in `water-operations.ts#servicePivot` (keep the `hasIrrigationSystem` check the
   comment describes), or require a persisted water right/well before servicing.
3. **F-05** — add the camelCase keys explicitly to `waterOpsInputSchema.properties`
   (`fieldId`, `field_id`, `machineId`, `machine_id`, `operator`, `operator_id`, `herdId`,
   `herd_id`, `mode`, `targetDay`, `target_day`, `forecastMinC`, `forecast_min_c`).
4. **F-06** — build the immediate response from `completedOrder` (or copy `status: 'complete'`
   and `progressPct: 100` into `data`).

Regression tests: (positive) `winterise_irrigation` with no machine completes and charges
6,000 c; (negative) `winterise_irrigation` with a tractor returns `IMPLEMENT_INCOMPATIBLE` and
`cashDelta === 0`; (negative) `servicePivot` on dryland returns `NO_IRRIGATION_SYSTEM` and
leaves `pivotUniformityPct` undefined.

