# Findings and fixes — planting-window farmer

Ranking: **Critical** (core-loop blocker / state corruption / harness crash / money mint),
**High** (advertised capability dead, materially misleading, economically
exploitable, or major compliance gap), **Medium** (partial mechanic, hidden
state, material agent friction), **Low** (localized schema/document/helper drift).
All findings are **source-verified**; none was runtime-probed.

| ID | Severity | Title | Stage |
|---|---|---|---|
| F28-01 | High | `get_replant_advice` trusts caller `crop` over persisted stand crop | 4 |
| F28-02 | Medium | No persisted intended planting day; timing penalty/coverage void keyed to completion day | 3, 7 |
| F28-03 | Low | `get_crop_guide` publishes `finalPlantingDay` for sorghum only | 2 |
| F28-04 | Low | `rainMmLast48h` echoed by `get_replant_advice` but absent from schema fallback inventory | 1, 4 |
| F28-05 | Low | Residual `finalPlantingOverride` override path survives after public rejection | 3, 5 |

No Critical findings were found. Counts: High 1, Medium 1, Low 3.

---

## F28-01 — High — `get_replant_advice` trusts caller `crop` over the persisted stand crop

**Evidence (source-verified).**
`src/farmbench/tools/registry/observability.ts#getReplantAdvice:2748-2751`:

```ts
const cropArg =
  stringArgAny(input, 'crop', 'cropId', 'crop_id') || stand?.cropId;
const cropId = cropArg as keyof typeof REPLANT_TRIGGERS;
const supported = Object.hasOwn(REPLANT_TRIGGERS, cropId);
```

That `cropId` drives `replantTriggered(...)` (`:2763-2767`), the returned
`cropId` (`:2787`), and `targetPlantsPerAcre` when no persisted target exists
(`:2790-2798`). `REPLANT_TRIGGERS` (`timing-curves.ts:484-542`) has sharply
different thresholds (corn 18,000 vs soybean 65,000 plants/ac), so a caller can
invert `replantRecommended` (`:2801-2802`) and misreport the target population.
The caller value is silently honoured rather than echoed in `ignoredArgs`, unlike
`plantingDay`/`rainMmLast48h` (`:2753-2756`). The schema admits `crop` through
`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, so the override is reachable
through the provider surface. Settlement correctly uses `stand.cropId`
(`crop-zones.ts:1893-1897`), so this is an advisory-layer defect.

Prior audit labelled this F28-A (Low); re-derived still open. Elevated to High
because the tool is the sole replant decision support for this persona and can
materially mislead a decision that posts real seed cost/cash.

**Exact fix.**
`src/farmbench/tools/registry/observability.ts#getReplantAdvice`: derive the
trigger crop solely from persisted state:

```ts
const cropId = stand?.cropId as keyof typeof REPLANT_TRIGGERS | undefined;
const supported = cropId !== undefined && Object.hasOwn(REPLANT_TRIGGERS, cropId);
const ignoredCallerFields = [
  ...(Object.hasOwn(input, 'plantingDay') ? ['plantingDay'] : []),
  ...(Object.hasOwn(input, 'rainMmLast48h') ? ['rainMmLast48h'] : []),
  ...(['crop', 'cropId', 'crop_id'].filter((k) => Object.hasOwn(input, k))),
];
```

and keep all trigger/target reads guarded by `supported && cropId !== undefined`.
Add `crop`/`cropId`/`crop_id` to the handler's `ignoredArgs` echo so the
ignored-argument policy holds. Update the tool description to state that crop is
always the persisted stand crop.

**Positive regression scenario.** A corn stand at 20,000 emerged plants/acre on
day 100 with no persisted `replantRecommended`: `get_replant_advice` with no crop
argument returns `cropId: 'corn'`, `replantRecommended: false` (20,000 ≥ 18,000),
and target 32,000.

**Negative regression scenario.** The same stand called with
`crop: 'soybean'` must return `cropId: 'corn'`, `replantRecommended: false`, and
`ignoredArgs` containing `crop`; before the fix it returns
`replantRecommended: true` with a 135,000 target — a flipped decision.

---

## F28-02 — Medium — no persisted intended planting day; timing penalty and coverage void keyed to completion day

**Evidence (source-verified).**
`WorkOrderEffectData` for `plant_crop` (`src/farmbench/engine/scheduler/work-orders.ts:155-195`)
has no intended-day field. `applyPlantCompletion`
(`src/farmbench/engine/crop-completion.ts:840,862-868,1070,1128`) uses
`completedClock.day` for both `plantingJanDay` (fitness and coverage void) and the
stand's persisted `plantingDay`. A booking made in the optimal window that stays
`QUEUED` until a later phase is therefore penalized by the later completion day.
Documented intent (`lat.md/scheduler.md#Carry-over and resume`, prompt stage 3)
expects an intended planting day to persist.

**Exact fix.**
Add `readonly intendedPlantingDay?: number` to
`WorkOrderEffectData.plant_crop` (`scheduler/work-orders.ts:155-195`) and stamp
it in `createPlantingWorkOrder`'s `plantEffect`
(`registry-work-order-planting.ts:1567-1588`) from `state.clock.day` at booking.
In `crop-completion.ts#applyPlantCompletion`, prefer
`effectData.intendedPlantingDay ?? completedClock.day` for `plantingJanDay`
(`:840`) and stand `plantingDay` (`:1070,1128`), validating it is a safe integer
in 1..365 of the order's year. Add the field to
`scheduler/work-orders.ts#WorkOrderEffectData` invariants if a closed validator
exists. Keep completion-day fallback for legacy orders so hashes of existing
artifacts are unchanged when the field is absent.

**Positive regression scenario.** Book a corn plant order on optimum run day
(inside 110–125 Jan DOY), let it queue one day, then complete it: stand
`plantingDay` and `plantingFitness` reflect the booking day, not the later
completion day.

**Negative regression scenario.** An order with a corrupt/future
`intendedPlantingDay` is refused at completion (or falls back to completion day)
rather than minting an out-of-range fitness; a late booking still receives the
late-tier penalty and coverage void.

---

## F28-03 — Low — `get_crop_guide` publishes `finalPlantingDay` for sorghum only

**Evidence (source-verified).**
`src/farmbench/tools/registry/observability.ts#getCropGuide:1714-1716`:

```ts
...(catalogCrop.id === 'sorghum'
  ? { finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id) }
  : {}),
```

`FINAL_PLANTING_DAYS` (`timing-curves.ts:982-992`) has dates for many crops, and
`plantingWindowDeadlines` (`work-order-planning.ts:306-352`) publishes them to
`get_upcoming_obligations`. A text-only agent asking for a corn or canola guide
cannot see the final-planting date in that response.

**Exact fix.** Replace the sorghum-only condition with:

```ts
...(finalPlantingDayForCrop(catalogCrop.id) !== null
  ? { finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id) }
  : {}),
```

and add `finalPlantingBasis: 'janDayOfYear'` (or the run-day conversion via
`runDayFromJanDayOfYear`) so the reader knows the unit.

**Positive regression scenario.** `get_crop_guide(crop: 'corn')` returns the
corn final-planting date alongside its optimum window.

**Negative regression scenario.** A crop with no published final date (e.g. a
cover crop) returns no `finalPlantingDay` and no fabricated value.

---

## F28-04 — Low — `rainMmLast48h` echoed by `get_replant_advice` but absent from the schema fallback inventory

**Evidence (source-verified).**
`getReplantAdvice` (`observability.ts:2755,2805-2807`) checks and echoes
`rainMmLast48h`, and the tool description says recent rain comes from persisted
stand data. But `rainMmLast48h` appears nowhere in
`src/farmbench/tools/input-schema-fallbacks.ts`; generated read-tool schemas are
closed (`registry.ts#fallbackInputSchema`, `additionalProperties: false`), so a
provider cannot actually send that key and receive the documented echo.
`plantingDay` *is* declared (`:851`, `:1575`). The same local-rain truth remains
observable through `get_field_microclimate` (`observability.ts:2415-2416`), so no
capability is lost.

**Exact fix.** Add `'rainMmLast48h'` and `'rain_mm_last_48h'` to
`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (or the per-tool
`TOOL_ARG_KEYS_BY_NAME['get_replant_advice']` entry), and add a dispatch parity
case in the ignored-argument policy report so the echo is reachable.

**Positive regression scenario.** A provider call with `rainMmLast48h: 40`
validates and returns `ignoredArgs: ['rainMmLast48h']` with crust loss computed
from `stand.crustRain48hMm`.

**Negative regression scenario.** A malformed `rainMmLast48h` value is rejected
at the boundary (`VALIDATION_ERROR`) rather than silently changing crust loss.

---

## F28-05 — Low — residual `finalPlantingOverride` override path survives after public rejection

**Evidence (source-verified).**
The public tool now rejects `finalPlantingOverride` with `VALIDATION_ERROR` and
never stores it (`registry-work-order-planting.ts:1334-1345`, zoned `:1825-1831`)
— prior V28-01 is resolved. However, the settlement path still honours it:
`crop-completion.ts:860-868` passes `effectData.finalPlantingOverride` into
`finalPlantingCoverage`; `WorkOrderEffectData`
(`scheduler/work-orders.ts:185`) still declares it;
`state/invariants-foundation.ts:822-823` still validates it; and
`finalPlantingCoverage` retains an internal override parameter. Any non-tool
writer of `effectData` could therefore still void the 0.7 penalty. No public
route was found, so severity is Low (defense-in-depth/helper drift).

**Exact fix.** Remove `finalPlantingOverride` from
`WorkOrderEffectData.plant_crop` and from `invariants-foundation.ts:822-823`;
call `finalPlantingCoverage(crop.id, plantingJanDay)` with no third argument in
`crop-completion.ts:862`; drop the override parameter from
`timing-curves.ts#finalPlantingCoverage` (or make it a private test-only helper
with a distinct name). Keep the tool-side rejection as the authority.

**Positive regression scenario.** A post-deadline planting still incurs the 0.7
`FINAL_PLANTING_VOID_FACTOR` fitness haircut.

**Negative regression scenario.** A hand-crafted work order carrying an
`finalPlantingOverride: true` field in `effectData` is refused by the invariant
sweep / cannot suppress the void, and a public `plant_field` call with that
argument returns `VALIDATION_ERROR`.

---

## No finding (verified clean)

The following concerns from the prompt were checked and found correct in current
source (source-verified): seed charged only when bound, no double seed charge on
activation, non-destructive rejection rollback, run-day ↔ Jan-day conversion,
frost override requirement, carryover plant-back wait, active-event + filed-acreage
gates on prevented-planting claims, one-shot indemnity, flowering-heat loss in
`thermalQuality`, sale-outlet grade parity, and 365-day horizon constants. See
[verification.md](verification.md).
