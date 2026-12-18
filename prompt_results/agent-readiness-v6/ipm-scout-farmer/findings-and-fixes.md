# Findings and fixes

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. Every finding gives an exact file/symbol fix and a positive and negative regression scenario. No source was modified during this audit.

## High

### IPM-03 — Free-scout treatment decision uses daily degree-days and an unqualified disease pressure, blocking justified insect/weed sprays

**Evidence:** source-verified + source-derived arithmetic. `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` computes `degreeDays` from `pestDegreeDaysForDay(...)` (one day) and feeds it to `pestAdvisoryPressure`; `pressure = input.stand.infectionPressure ?? pestAdvisoryPressure(...)`, without checking that the persisted infection pressure belongs to `profile.kind`. `src/farmbench/tools/registry/field-work.ts#scout_field` persists `epidemiology.treatment.treat` into `field.scoutingHistory`. `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` refuses a booking when the latest matching treatment says `treat: false`. Settlement instead uses accumulated GDD (`src/farmbench/engine/agronomy.ts#pestPressureComponents`, `degreeDays: stand.gddAccrued`). With corn economics, advisory pressure 0.013–0.057 stays under thresholds 0.070–0.253 for representative daily DD 8–16. `pestDegreeDayPressure` itself has live callers, so prior H-40-1 does not reproduce.

**Fix:**
1. In `pestEpidemiologyAdvice`, compute pressure from the stand's accumulated GDD: add `accumulatedDegreeDays` to the input and pass `degreeDays: Math.max(0, input.stand.gddAccrued)` to `pestAdvisoryPressure`; keep the daily value only as `todayDegreeDays` in the advisory block.
2. Use persisted infection pressure only when `input.profile.kind === 'disease'`: `pressure = input.profile.kind === 'disease' && typeof input.stand.infectionPressure === 'number' ? clamp(input.stand.infectionPressure) : pestAdvisoryPressure(...)`. Set `pressureSource` accordingly (`'persisted_infection'` only for disease).
3. In `field-work.ts#scout_field`, store `decisionSource: 'paid_visit' | 'walk'` (and `profileId`, `kind`) on the scouting entry, and in `sprayThresholdBlock` prefer the freshest *matching* positive treatment when a newer same-guild walk is advisory-negative, or require re-scouting via `scout_field_visit` when the latest matching treatment source is `walk` and negative. Keep the refusal code and `enablingTool` stable.

**Positive regression:** plant corn, reach a day with stand GDD ≥ 550 and high pressure; `scout_field` returns `epidemiology.treatment.treat === true` and `spray_field` books (subject to other gates), with `pressureSource` reflecting the profile's guild.

**Negative regression:** a non-susceptible stage or a crop with no profile still yields `treat === false` / `treatment: null` and a spray refuses with `BELOW_ACTION_THRESHOLD` or `SCOUT_REQUIRED`; a stand with a persisted disease infection pressure must not raise an insect profile's pressure.

### IPM-06 — `pestObservationAlerts` prices thresholds with a flat crop value, prompting unprofitable sprays on low-value crops

**Evidence:** source-verified. `src/farmbench/engine/observe-views.ts` calls `pestObservationAlerts(state)` with no catalog; `src/farmbench/engine/pests.ts#pestObservationAlerts` uses `pestCropValueCentsPerAcre(crop) ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE` (100,000¢). Catalog values are 36,000–70,000¢/acre for oats, barley, winter wheat, sorghum, sunflower, dry bean and soybean. Worked barley/FHB case: alert threshold 0.133 vs true 0.312.

**Fix:** thread the catalog through `buildObservation` → `fieldDecisionViews` → `pestObservationAlerts(state, catalog)` (the function already accepts a catalog argument), so each field uses `pestCropValueCentsPerAcre(catalogCrops.find(c => c.id === field.cropStand?.cropId))`; only fall back to a disclosed `valueBasis: 'provisional_flat_proxy'` when the crop genuinely has no price/yield row, and mark the alert `basis: 'advisory-projection'`, `settlementInput: false`.

**Positive regression:** on barley at 35% FHB pressure with catalog value 42,750¢, no `pest:threshold:` alert is emitted; at 35% on corn (101,200¢) the alert is emitted at the correct threshold.

**Negative regression:** a crop with no catalog price still yields a bounded, labelled advisory (or no alert), never an unqualified "spray_field" instruction; `pestTreatmentDecision` and settlement continue to use the catalog-derived value.

## Medium

### IPM-01 — Threshold decision is not re-checked when a spray is activated or resumed (prior open item, re-verified)

**Evidence:** source-verified. `sprayThresholdBlock` has exactly one caller, `src/farmbench/tools/registry/field-work.ts#spray_field` (booking). `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` re-checks `checkStandardSprayBlocks` (label mirror) and REI only; `src/farmbench/tools/registry/scheduler.ts#resume_work_order` routes through the same activation path. No threshold gate exists between a `QUEUED`/paused spray and its later execution.

**Fix:** in `activateOperationWorkOrder`, inside the existing `order.operation === 'spray' && effectData.kind === 'spray_field'` branch, call `sprayThresholdBlock(state, order.fieldId, effectData.productId)` before resource binding; return `code: blocked.code` with `data: { ...blocked.data, id }`. Do the same in the resume decision path (`autoResumeDecision`/`resume_work_order`) so a paused spray cannot resume past a stale or flipped treatment. Keep the gate idempotent: it must not double-charge or rewrite `field.scoutingHistory`.

**Positive regression:** a fresh above-threshold scout allows activation of a queued spray; a queued spray whose scout goes stale by >45 days is refused at activation with `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED` and `enablingTool: scout_field`.

**Negative regression:** non-spray operations and non-spray work orders are unaffected; label-only blocks retain their existing `LABEL_VIOLATION` precedence and ordering; a repeated failed activation is idempotent under the dispatcher cache.

### IPM-02 — A zone-scoped scout persists a field-level pressure/treatment record (prior open item, re-verified)

**Evidence:** source-verified. `src/farmbench/tools/registry/field-work.ts#scout_field` computes `scopedComponents` from `zone.weedSeedbank`/`pestLevel`/`diseaseLevel` and uses them for the reply's noised values, but `scoutingEntry.pressure` and `treatment` are derived from the same zone values and persisted with no `zoneId`; the response echoes `zoneId` only in `data`. `sprayThresholdBlock` then treats the entry as valid for any whole-field or differently-zoned spray.

**Fix:** persist `zoneIds: [zoneId]` (or `scope: { zoneIds }`) on the `ScoutingObservationState` written by `scout_field`, extend the state type in `src/farmbench/engine/state/field-state.ts` and the projection in `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`, and in `field-work-resistance.ts#sprayThresholdBlock#matchingScout` require that a scoped record's `zoneIds` intersect the spray order's resolved zone set (`acresForZoneCreate`) before it can satisfy the scouting prerequisite. For whole-field sprays, accept only unscoped records.

**Positive regression:** a zone-scoped scout on `Z-01` satisfies a spray scoped to `Z-01` and is disclosed with its zone id in `get_scouting_history`.

**Negative regression:** the same record does not satisfy a whole-field spray or a `Z-02`-only spray; it returns `SCOUT_REQUIRED` with `enablingTools: ['scout_field','scout_field_visit']` and no state mutation.

### IPM-04 — Three divergent, undisclosed scouting freshness windows

**Evidence:** source-verified. `src/farmbench/engine/pests.ts#PEST_SCOUTING_WINDOW_DAYS = 7` governs `pestScoutingAccumulatedPressure` and therefore observation `pestPressure`/`pestObservationAlerts`; `src/farmbench/engine/application-constraints.ts#hasRecentScouting` defaults to 14 days and drives `scoutingEfficacyFactor` (`1` vs `0.7`) in `applySprayWorkOrderCore`; `src/farmbench/tools/registry/field-work-resistance.ts#SPRAY_SCOUT_FRESHNESS_DAYS = 45` governs booking. None of the three is published on the spray card or the whole-field status.

**Fix:** in `field-work.ts#spray_field` description and result `data`, publish `scoutFreshnessDays: 45`, `efficacyWindowDays: 14`, `advisoryPressureWindowDays: 7` from a single exported constant object in `field-work-resistance.ts`; add `field.scoutingHistory[0]` age to `get_field_status` and the `pestPressure` observation block; echo the applicable efficacy factor in the booking result when the freshest scout is older than 14 days.

**Positive regression:** a scout 10 days old books a spray with `efficacyWindowDays: 14` and full efficacy; 20 days old books with a disclosed 0.7 efficacy factor.

**Negative regression:** a scout 50 days old is refused at booking with the 45-day reason; no code path silently changes efficacy without disclosing the window.

### IPM-05 — Walk-then-paid-visit on the same field/day mints duplicate scouting ids and drops the paid visit

**Evidence:** source-verified. `field-work.ts#scout_field` mints `SCOUT-<field>-<year>-<day>-<n>` from a per-field/day sequence; `info-economy.ts#scout_field_visit` mints the same prefix with `n = totalPaidRecords + 1` (global count). `info-records.ts#appendFieldScoutingObservation` prepends without dedupe, and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertFieldSensingState` rejects duplicate scouting ids globally, so `invokeToolCore` returns `VALIDATION_ERROR / INVARIANT_VIOLATION` and the paid visit's cash, hours and record are not committed.

**Fix:** extract one id allocator, e.g. `src/farmbench/engine/scouting.ts#nextFieldScoutingId(state, fieldId, source)`, that scans both `field.scoutingHistory` and `info.scoutingHistory` for the `SCOUT-<field>-<year>-<day>` prefix and returns `max(existing suffix) + 1` with a distinct source tag (`-W` walk / `-V` visit) so ids can never collide; call it from both handlers and keep `appendFieldScoutingObservation` idempotent by id.

**Positive regression:** a walk followed by a paid visit on F-001 on the same day produces two distinct ids, both visible in `get_scouting_history`, and cash/hours are charged exactly once.

**Negative regression:** replaying the same call id under the dispatcher cache still produces one record; a third same-day scout of either kind gets a unique increasing id and passes invariants.

### IPM-07 — Free scout persists un-noised pressure with a fixed uncertainty

**Evidence:** source-verified. `field-work.ts#scout_field` returns noised `observed` weeds/insects/disease but writes `pressure: max(scopedComponents…)` and `uncertainty: 0.08` to `field.scoutingHistory`. `pests.ts#pestObservationAlerts` and `pestIncidentAdvisory` aggregate the persisted value; `sprayThresholdBlock`'s `scoutingPressureBlock` fallback reads it when `treatment` is absent. This is the prior precision-agronomy PAF-06 pattern, still present.

**Fix:** persist the noised `observed` maximum (the same values returned to the agent) as `pressure`, and set `uncertainty` from `1 − noiseMultiplier × 0.55` (or reuse `scoutingObservation.precision`); keep a separate `hiddenPressure` field only in engine-internal state if settlement needs it, and never publish it. Apply the same change to the paid-visit projection in `info-records.ts#toScoutingObservationState` (it already uses noisy values, so only `uncertainty` needs alignment).

**Positive regression:** a scout with `noiseMultiplier = 0.5` persists a pressure that differs from the un-noised component maximum within the published error band, and `get_scouting_history` shows an uncertainty consistent with the noise.

**Negative regression:** a sensor-less scout (`noiseMultiplier = 1`) still publishes a finite pressure in [0,1] and a bounded uncertainty; alerts and the fallback gate consume only the noised value.

### IPM-10 — No committed 365-day persona / calendar-spray / no-treatment counterfactual for threshold discipline

**Evidence:** source-verified for absence; committed-artifact for the dated generic baseline. `docs/reference/scripted-year-baseline.json` (dated 2025-11-30, ruleset `standard`, seeds 1/2/3) records `profitable: false`, `harvestedCropLots: 0` and large negative profits; it is not an IPM persona lane and not a counterfactual.

**Fix:** add a committed `ipm-scout-farmer` lane to `src/farmbench/runner/personas.ts` and three lenses (threshold, calendar, no-treatment) to `src/farmbench/runner/scenario-library.ts`, with identical seed/ruleset/opening and only the spray decision rule varied; regenerate the reference artifact and publish profit, harvested lots and NAV per lens. Do not treat seed 1 or generic reference profitability as persona evidence.

**Positive regression:** the committed artifact contains three clean-outcome 365-day attempts with the persona's seed set and shows whether threshold discipline has higher median profit than calendar and no-treatment arms.

**Negative regression:** if any lens fails clean-outcome/validity gates, it is excluded from the comparison rather than reported as a win; missing or malformed lens rows fail the publication check.

## Low

### IPM-08 — `projectResistanceTrajectory` has no live caller or tool surface

**Evidence:** source-verified. A `src/`-wide search finds `projectResistanceTrajectory` only at its definition (`src/farmbench/engine/pests.ts`); no registry entry or observation block exposes it.

**Fix:** either register a read-only `get_resistance_trajectory` tool in `src/farmbench/tools/registry/observability.ts` that calls `projectResistanceTrajectory` with state-derived `initial = fieldMoaResistance(state.workOrders, fieldId)` and publishes it with `basis: 'advisory-projection'`, or delete the helper and its doc claim if it is intentionally not an agent capability.

**Positive regression:** a tool call returns a bounded trajectory that begins at the live resistance and respects same-mode/under-dose/tank-mix flags.

**Negative regression:** the projection never mutates work orders, ledger or NAV; a field with no completed sprays returns all zeros.

### IPM-09 — Per-pass same-mode accrual is documented for sprays but only implemented for weed passes

**Evidence:** source-verified. `crops.md` states repeated same-mode sprays accrue via `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`/`resistanceStampAfterPass`; `resistanceStampAfterPass` is called only by `src/farmbench/engine/crop-operations.ts#weedResistanceForOrder` (mechanical weed passes). `agronomy.ts#fieldMoaResistance` uses `resistanceFactorAfterSpray`, which adds nothing for the first use of a mode, so a rotating spray program reads exactly 0 resistance.

**Fix:** choose one authority and align both sides: either add a bounded per-pass accrual to `fieldMoaResistance`'s per-order update (e.g. call `resistanceStampAfterPass` for streak 1 and fold under-dose/tank-mix increments on top), or correct `lat.md/crops.md#Rotation memory` and `lat.md/precision-agronomy.md#Pest pressure` to state that per-pass accrual applies to weed passes only and spray resistance accumulates on repeated same-mode streaks.

**Positive regression:** after two same-mode sprays the live resistance is > 0 and the observation `sprayResistance` block matches the documented increment; after rotation the streak resets.

**Negative regression:** a first-time spray on a clean field cannot create resistance from nothing; no negative or >1 resistance value reaches the gate.

## Resolved since prior audit

- **M-40-3 — resolved, source-verified.** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` now computes `scoutingApplicable` from `pestProfileForCrop(cropId, {weeds:1, insects:1, disease:1}) !== undefined`, so crops without a published pest profile are not refused with `SCOUT_REQUIRED`; the consultation and resistance gates still apply.
- **H-40-1 — does not reproduce, source-verified.** `pestDegreeDayPressure` has live callers in `field-work-advisory.ts`, `observe-views.ts` and `observe-alerts.ts`; its advisory-only role is documented in `lat.md/precision-agronomy.md`. Its *input* (daily degree-days) is the defect now recorded as IPM-03, not its lack of callers.
- **IPM-01 and IPM-02 — still open, re-verified.** Both were re-derived from current source (booking-only threshold call; zone-scoped scout persisted without zone metadata) and are retained at the prior Medium ranking with current evidence.
