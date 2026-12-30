# Stage 4 — Live settlement path

## Scope

Whether `advancePestPressure` (from `agronomy.ts`), `diseaseInfectionPressure` (from
`crop-zones.ts`) and `sclerotiniaDiseasePressure` (from `crop-completion-harvest.ts`, where
applicable) actually change persisted crop/zone quality or yield for `potato_pvy` /
`potato_blackleg`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| `advancePestPressure` is invoked in the tick | PASS | `agronomy.ts:966` inside `pestPressureComponents` | source-verified |
| `diseaseInfectionPressure` is invoked in the tick | PASS | `crop-zones.ts:2087` inside `cropWeatherStress` | source-verified |
| `sclerotiniaDiseasePressure` applies to potato | N/A | `sclerotiniaAffectsCrop('potato') === false`; hosts are `dry_bean`/`sunflower` (`pests.ts:669`) | source-verified |
| Profile used by the tick's disease pressure is provisional | **FAIL** | `profileForCropState` in `crop-zones.ts:2070` and `agronomy.ts:1701`/`2227` omits `includeProvisional` | source-verified |
| Persisted pressure reflects a provisional profile | **FAIL** | `cropStand.infectionPressure` is only written from `cropWeatherStress` (`agronomy.ts:2013`). At potato `emergence` it is 0; at `vegetative`+ it is late-blight psyllid-free late blight; proven by the selector trace | source-verified |
| Harvest quality/yield consumes a provisional profile | **FAIL** | `crop-completion-harvest.ts` potato branch (`1170-1260`) uses `potatoBlightPressure` → `potatoBlightProtectantWindow` → `potatoBlightTimingAdjustment`; `settlementProfile` (`1433`) is `profileForCropState` without provisional and resolves to `potato_late_blight` | source-verified |
| Zoned harvest consumes a provisional profile | **FAIL** | `crop-zone-commit.ts` has wheat/barley, dry-bean/sunflower, corn/soybean disease branches only; potato has no zoned disease branch | source-verified |
| Night stamp of settled profile | PASS (for late blight only) | `agronomy.ts:2111` stamps `cropQuality.settledPestProfileId = settledProfile.id`; `settledProfile` never resolves to a provisional key | source-verified |

## Trace

Public tool → internal state:

- `scout_field` (`field-work.ts:708`) → `pestProfileForCrop(..., includeProvisional: true)` may
  return `potato_pvy` at `emergence` → only writes a `scoutingHistory` record and a
  `tuple(treatment)`; no `cropStand` or `cropQuality` field is written for that profile.
- Tick (`tick.ts#runTick` → agronomy system) → `cropWeatherStress` → `diseasePressure` from
  late blight only → `advanceFieldCrop` persists quality.
- Harvest (`crop-completion-harvest.ts#applyHarvestCompletion`) → potato branch uses the bespoke
  `potatoBlightPressure` band; `settlementProfile` → `potato_late_blight`; `pestSettlementEconomics`
  uses late blight's cost/efficacy/loss and feeds `settledValueFactor` (`drying`/`grading`).
- Ledger: `pestTreatmentChargeCents(profile, acres)` is called only for `profile` from
  `treatmentProfileForGuild`, which filters `provisional !== true` (`pests.ts:605`).
- No persisted state is written for `potato_pvy` or `potato_blackleg` on any path; the only
  durable trace is a scouting record whose `treatment.profileId` may name `potato_pvy`.

## Stage verdict

**Not functional** — neither key changes persisted crop or zone quality, yield, lot grade or
ledger. This is the core-loop blocker for the entity.
