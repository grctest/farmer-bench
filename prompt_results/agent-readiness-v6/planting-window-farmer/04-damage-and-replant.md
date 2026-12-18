# Stage 4 — Damage and replant

**Stage verdict: Partially functional.** Crusting, frost-kill, hail and heat
damage are persisted by agronomy/Night and the trigger curves are live in
settlement and advice; failed/queued replant attempts are non-destructive.
One High finding (F28-01, prior F28-A) remains: `get_replant_advice` selects the
replant trigger table from a caller-supplied `crop`, not the persisted stand crop.
**Evidence class: source-verified**; no runtime probe.

## Public surface

| Tool / action | Symbol | Entry | Phase/domain |
|---|---|---|---|
| `get_replant_advice` (`get_replant_advice`) | `observability.ts#getReplantAdvice` (order 1.95) | `observabilityToolEntries` | `*` / `observe`, read-only |
| `plant_field` with `replant:true` | `field-work.ts#fieldWorkToolEntries` → `registry-work-order-planting.ts#createPlantingWorkOrder` | order 11 | `*` / `field_work` |
| Zone terminate/replant | `registry-work-orders.ts#createTerminateWorkOrder`, `#terminationAllowedFor` | work-order group | `*` / scheduler |

`get_replant_advice` schema admits `fieldId`/`field_id` (required), `crop`/`cropId`/`crop_id`, `plantingDay`, `rainMmLast48h`; field-level stand observations and alerts
also carry `enablingTool: get_replant_advice` (`observe-alerts.ts:1301-1325`,
`work-order-planning.ts:333`).

## persisted damage path (agronomy / Night)

| Damage | Curve / authority | Persisted field | Settlement effect |
|---|---|---|---|
| Crusting emergence loss | `timing-curves.ts#crustingEmergenceLossFraction` (25 mm / 48 h, loam+clay-loam, 20–35%) | `crop-zones.ts:1859-1888` computes `crustRain48hMm`, `newCrustEvent`, `crustEmergenceFactor`; `agronomy.ts:1604,1971` persists `crustRain48hMm` and crust loss | Reduces emerged population; feeds `replantTriggered` at `:1889-1898`; `crop-completion.ts#applyPlantCompletion` folds crust loss into establishment |
| Frost kill | `frostKillFactor`, `crop-kill-gates.ts#evaluateCropKillGates` (`:55`), `water-rights.ts#frostGuardActiveOn` | `agronomy.ts:1863-1935` persists `stage: 'failed'`, `deathCause`, `dailyQuality: 0`, `cumulativeQuality ≤ 0.02` | Failed stand valued ~0 (`crop-valuation.ts#growingCropValueCents`) |
| Hail | `hailSwathIntensity`, `hailDamageForField`, `HAIL_KILL_THRESHOLD`, `HAIL_BACKGROUND_INTENSITY_SHARE` | deathCause/`hailDamagePct` on stand | `hailReplantRecommended` in advice; kill gate |
| Flowering heat | `floweringHeatYieldFactor`, `FLOWERING_HEAT_RULES`, `evaluateCropKillGates` (`:166`) | `floweringHotDays`, `floweringHeatFactor` folded into `thermalQuality` (`agronomy.ts:1919,2020-2031`) | Stage-specific grade/yield loss; see 06 |
| Shatter | `shatterLossFactor` | `crop-completion-harvest.ts:378`, `observe-views.ts:3109` | Harvest loss |

All five timing curves have **production callers** (source-verified; grep across
`src/farmbench`, excluding tests): `crustingEmergenceLossFraction` →
`crop-zones.ts:1871` + `observability.ts:2769`; `replantTriggered` →
`crop-zones.ts:1893` + `observability.ts:2763`; `floweringHeatYieldFactor` →
`crop-kill-gates.ts:166`; `crustingStandFactor` and `lodgingLossFactor` are
advisory aliases with no production caller, as documented.

## get_replant_advice trace and F28-01

Handler (`observability.ts:2731-2813`):

1. `field = readField(state, fieldId)`; unknown → `UNKNOWN_ID`.
2. `cropArg = stringArgAny(input, 'crop','cropId','crop_id') || stand?.cropId` (`:2748-2749`) — **caller crop wins**.
3. `cropId = cropArg` cast to `keyof REPLANT_TRIGGERS`; `supported = Object.hasOwn(REPLANT_TRIGGERS, cropId)` (`:2750-2751`).
4. `plantingDay = stand?.plantingDay ?? NaN` (`:2752`) — persisted (V28-02 resolved).
5. `trigger = supported && finite plants && finite plantingDay ? replantTriggered(cropId, plants, janDayOfYearFromRunDay(plantingDay)) : false` (`:2758-2768`).
6. `crustLoss = crustingEmergenceLossFraction(stand?.crustRain48hMm ?? 0, field.soil.texture)` (`:2769-2772`) — persisted (V28-02 resolved).
7. `feasible = replantFeasibleForDay(state.clock.day, stand.gddTarget)` (`:2777-2780`).
8. `replantRecommended = stand?.replantRecommended ?? (trigger && feasible)` (`:2801-2802`); `targetPlantsPerAcre` uses caller-selected trigger table when no persisted target (`:2790-2798`).
9. Caller `plantingDay` / `rainMmLast48h` echoed in `ignoredArgs` (`:2753-2756,2805-2807`).

**Defect (F28-01, High):** step 2 lets a caller replace the persisted crop for
the `REPLANT_TRIGGERS` lookup. Trigger thresholds differ sharply (corn 18,000
plants/ac vs soybean 65,000), so a caller can invert `replantRecommended` and
the published target population. The caller crop is silently honoured rather
than echoed as ignored, violating the ignored-argument policy for a read whose
whole purpose is decision support. Prior audit labelled this F28-A (Low); it is
re-derived as still open and ranked High because it can materially mislead a
replant decision that posts real seed cost/cash (see findings).

## Replant execution and non-destructive failure

- `plant_field` with `replant:true` is accepted only when the existing stand is
  failed (`effectData.replant === true && stand.replantRecommended === true`,
  `crop-completion.ts:794-800`) or a replant was recommended; otherwise an
  occupied field is refused.
- `applyPlantCompletion` replaces stale seed/variety identity for a replant
  (`crop-completion.ts:344,1258`) so a second pass does not read an older seed lot.
- Replant economics use the same remaining-season GDD path as advice
  (`registry-work-order-planting.ts#replantAssumptionsFor`, `replantEconomics`,
  `varieties.ts#remainingSeasonGddForDay`).
- Queued/capacity-failed bookings remove the proposal without debiting seed
  (Stage 3), so a failed replant attempt is non-destructive.
- `createTerminateWorkOrder` refuses a healthy non-cover stand with `NOT_A_COVER`;
  failed stands and standless zones can be cleared (`registry-work-orders.ts#terminationAllowedFor`).

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — single `get_replant_advice` entry; `plant_field` replant arg admitted | Registry symbols |
| Reachable | Pass — requires only an existing field; enabling tools published | Handler, `observe-alerts.ts` |
| Executed | Pass — advice reads persisted stand; settlement persists damage via agronomy/Night | Symbols above |
| Effective | **Partial** — persisted damage is live, but advice `cropId`/trigger/target are caller-selectable (F28-01) | `getReplantAdvice:2748-2768` |
| Observable/recoverable | Pass — `replantRecommended`, `replantFeasible`, `crustLossPct`, alerts with enabling tools | Handler data, `observe-alerts.ts` |
| Settled/durable | Pass — damage persists on stand and survives tick/rollover via stand fields and history | `agronomy.ts`, invariants |
| Repeatable/economical | Pass — deterministic curves and one-shot seed consumption | `input-market.ts` marker |

## Material claims

- **source-verified**: curve callers, persisted damage fields, replant gating, non-destructive rejection.
- **historical**: prior V28-02 (caller planting-day/rain trusted) is fixed; prior F28-A remains as F28-01.
- **not re-probed**: no dispatcher call executed.
