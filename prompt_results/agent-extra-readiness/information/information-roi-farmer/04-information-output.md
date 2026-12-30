# 04 — Information output: does scouting produce something an agent can act on?

**Question.** Does `scoutingObservation` (and the `scout_field_visit` tool) produce a result the agent can act on, rather than a notice?

**Stage verdict: PASS for the paid scouting visit, but the same actionable decision is available free through `scout_field`.** The visit returns a noisy reading with an 80% error band, precision, and (when a standing crop exists) a computed economic threshold decision. That decision is stored on `field.scoutingHistory` where the spray booking gate and the spray-efficacy settlement factor read it. However, the free `scout_field` walk writes an equivalent treatment record and passes the same gate, so the paid visit's marginal value is thin.

## What the paid visit returns (runtime-probed, seed 1)

`probes/probe-01-orientation-exposures.seed1.out` → `scoutFieldVisit`:

- `record.focus: nutrient`, `record.observation.values`:
  - `nitrateNitrogenKgHa: 53.933`, `phosphorusKgHa: 41.138`, `potassiumKgHa: 204.093`, `ph: 6.6`, `organicMatterPct: 4.116`
- `record.observation.precision: 0.778`; `errorBand`: `{ nitrateNitrogenKgHa: 3.977, phosphorusKgHa: 2.355, potassiumKgHa: 12.396, ph: 0.077, organicMatterPct: 0.217 }`.
- `costCents: 2500`, `ownerHours: 0.75`, `sensorMultiplier: 0.62`, `subscriptionMultiplier: 0.65` (with the sensor+subscription purchased in the same probe).
- The payload is a structured reading with a value + uncertainty band, not a notice.

When a crop is standing and the focus is `pest` or `weed`, `scout_field_visit` also computes `treatment` from `pestTreatmentDecision` (`src/farmbench/tools/registry/info-economy.ts`, inside the `scout_field_visit` invoke):

```ts
const profile = profileForCropState(stand.cropId, components, { stage: stand.stage, includeProvisional: true });
const economic = pestTreatmentDecision({ profile, pressure, cropValueCentsPerAcre, stageSusceptible });
return { treat: economic.treat, economicThreshold, currentPressure, profileId };
```

- The same tool appends the record to `field.scoutingHistory` via `appendFieldScoutingObservation(candidate, toScoutingObservationState(record, treatment))` — so the result is on the live path, not just in the tool `data`.

## Live consumers (source-verified)

1. **Spray booking gate** — `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` (line 118) reads `field.scoutingHistory`, matches focus to the product guild (herbicide → `weed`, insecticide → `insect`, fungicide → `disease`) and returns:
   - `ENABLING_TOOL_REQUIRED` / `SCOUT_REQUIRED` when no fresh matching record exists,
   - `BELOW_ACTION_THRESHOLD` when the record's `treatment.treat === false`,
   - `null` (allow booking) when the record is fresh and `treat !== false`.
   The block is called from `src/farmbench/tools/registry/field-work.ts#spray_field` (order 15) before creating a spray work order.
2. **Spray efficacy settlement** — `src/farmbench/engine/crop-operations.ts` (around line 1048) calls `hasRecentScouting(field.scoutingHistory, year, day)` (14-day window) and `scoutingEfficacyFactor(scouted)` (`src/farmbench/engine/application-constraints.ts#scoutingEfficacyFactor`), which returns `1` with recent scouting and `0.7` without. That multiplier feeds the completed spray's control effect and therefore harvest yield.
3. **Observation/staleness surfaces** — `src/farmbench/engine/pests.ts#pestIncidentAdvisory` / `pestScoutingAccumulatedPressure`, and the observation's `pestObservationAlerts` (`src/farmbench/engine/pests.ts#pestObservationAlerts`), read `field.scoutingHistory` into alerts.

## Runtime evidence for the gate and the free alternative (seed 1)

`probes/probe-07-scout-walk-vs-visit.seed1.out` (engine-level, same `sprayThresholdBlock` and `scoutingEfficacyFactor` functions used by the tool and settlement):

| Case | `sprayThresholdBlock` result | `scoutingEfficacyFactor` |
|---|---|---|
| No scouting record | `ENABLING_TOOL_REQUIRED` / `SCOUT_REQUIRED` | `0.7` |
| Fresh free-walk record (`source: 'walk'`, `treatment.treat: true`, day 110) | `null` (allowed) | `1` |
| Fresh paid-visit record (`source: 'sensor'`, same treatment) | `null` (allowed) | `1` |
| Stale walk (day 80, now 110) | — | `0.7` |

And the source confirms `scout_field` (order 17.5 in `src/farmbench/tools/registry/field-work.ts`) persists a `treatment` and `scoutingHistory` entry with **no `payCash` call**. So the paid visit is not the only route to the gate or to the 1.0 efficacy factor.

## The default zoned field breaks the treatment path (seed 1)

`probes/probe-10-zoned-field-bypass.seed1.out` shows that after planting on the default field `F-001`:

- `field.cropStand` is `null`; the stand lives in `field.zones[].cropStand`
  (`zoneStages: ["emergence","emergence"]`).
- `scout_field_visit` returns `code: OK` with a weed reading, but the persisted
  `field.scoutingHistory` entry has **no `treatment`** field.
- `scout_field` returns `NO_CROP` ("nothing to scout on bare ground").
- `spray_field` does not return `ENABLING_TOOL_REQUIRED` — it passes the
  scouting gate and only fails on the weather window.

All three code paths read `field.cropStand` directly
(`src/farmbench/tools/registry/info-economy.ts` `scout_field_visit`,
`src/farmbench/tools/registry/field-work.ts` `scout_field`,
`src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`).
This is finding H1 in [findings-and-fixes.md](findings-and-fixes.md); it means
the paid scouting visit's actionable decision is unreachable on the default
seed-1 field.

## What is weak / missing

- **The paid visit's unique value is the non-pest foci** (`nutrient`, `moisture`, `stand`), which no other paid/unpaid tool produces with sensor-tightened precision. Those readings have no engine-side consumer; they only inform the agent's own choice of fertilizer rate / irrigation / stand decision.
- **The `treatment` profile picks with `includeProvisional: true`.** The paid visit's treatment decision uses provisional pest profiles (`profileForCropState(..., { includeProvisional: true })`) while the free `scout_field` uses `pestProfileForCrop` (settlement excludes provisional profiles per `precision-agronomy`). Both are advisory reads, but the paid visit's threshold can be driven by a profile the settlement model will not price.
- **`scout_field_visit` is callable on bare ground** (`focus: nutrient` in probe-01 returned OK) but the treatment block is skipped (`stand === undefined` → no treatment). It cannot unlock a spray decision before the crop exists — expected.
- **Scouting history age-out**: `SCOUTING_HISTORY_LIMIT = 12` records per field in `infoNetwork`, and 12 in `field.scoutingHistory` via `appendFieldScoutingObservation`. All reads are bounded; no issue.

## How to fix

- Make the paid visit's gate contribution stronger than the free walk: e.g. let `sprayThresholdBlock` require a paid/precision record (or grade the threshold by `source`), or have `scout_field` write a pressure-only record that satisfies `hasRecentScouting` for the efficacy 0.7→1 step but not the `treatment.treat` threshold decision.
- Align the paid visit's `profileForCropState(..., { includeProvisional: true })` with the settlement profile authority (`profileForCropState` without provisional) so the treatment recommendation matches what settlement will actually price.
- Expose a consumer for nutrient/moisture/stand scouting readings: e.g. feed the nutrient `nitrateNitrogenKgHa` into the free `get_corn_mrtn_n_rate_band` or the `fertilise_field` rate guidance, and the moisture `soilWaterIndexWfps` into `irrigationWindowAdvice`, so a paid visit changes a recommended input rather than only the agent's private reasoning.
