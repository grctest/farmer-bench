# 04 Compost gates

## Scope

Does finished compost pass setback and winter gates only with a state-issued variance,
with a caller boolean ignored?

Docs: `lat.md/environmental-systems.md#Manure application`,
`lat.md/environmental-systems.md#Manure storage and valorization`,
`lat.md/weather.md#Daily weather`.

Source: `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`,
`src/farmbench/engine/manure-application.ts#manureSetbackCheck`,
`src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment`,
`src/farmbench/engine/manure-application.ts#manureVarianceActive`,
`src/farmbench/engine/manure-application.ts#issueManureVariance`,
`src/farmbench/engine/weather.ts#dailyWeather`,
`src/farmbench/tools/registry/manure-storage.ts` (`apply` action).

## What works (runtime-probed)

A cured swine windrow was applied to F-001 on day 363 (seed 1: `tMinC -3.8`,
`precipMm 0`, inside the Dec 21–Apr 1 window) with a 13,000 kg pit (520 AU, so the
calibrated liquid-CFO rule applies):

| Attempt | Result | Efficacy | Violations added |
|---|---|---|---|
| no variance | `OK` | 0.25 | `manure_runoff`, `manure_window` |
| caller `emergencyDnrVariance: true` | `VALIDATION_ERROR` (`must NOT have additional properties`) | — | none, no cash moved |
| state-issued `issue_dnr_variance` | `OK` | 0.50 | `manure_runoff` only |

- The winter cut is lifted only by the persisted
  `extendedSystems.manureVariances` record (`DNRV-0-0` from the
  `issue_dnr_variance` tool, which is the only writer). `manureVarianceActive`
  matches only `kind === 'emergency_dnr_variance' && issuedYearIndex === yearIndex`.
- The caller boolean never reaches the gate: the `manage_manure` input schema is
  `additionalProperties: false`, so the dispatcher refuses the key before the handler
  (and `apply_manure` echoes it in `ignoredArgs` instead of honouring it).
- `applyFinishedCompost` reads field-local weather through `weatherForField` with the
  session seed and the persisted field microclimate, so a frost pocket can decide the
  gate (rather than the regional series alone).
- Setback breach is enforced from persisted field distances (`manureSetbackCheck`):
  `home_yard` yields `distanceToHouseM = 25` against the 90 m `MANURE_SETBACK_M.houseM`,
  so the same run shows `manure_runoff` with and without the variance.
- The windrow id is preserved for the applied windrow (`COMPOST-0-300-0`) and the
  amendment is recorded on the field (`amendmentCountAfter: 1`).

## What is broken or missing for an AI agent

**F-01 — the snow-covered winter branch is unreachable.** Both `apply_manure`
(`src/farmbench/tools/registry/manure.ts:463`) and `applyFinishedCompost`
(`src/farmbench/engine/manure-storage.ts:1080`) feed the calibrated assessment
`snowCoverCm = precipMm > 0 && tMinC <= 0 ? 5 : 0`. The rule requires
`MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm = 10`
(`src/farmbench/engine/manure-application.ts:145`), so `snow_covered_ground` can never
be appended. A 365-day seed-1 scan of `manureWinterSpreadAssessment` for a 520 AU
liquid CFO returns **0 snow-prohibited days** (frozen-ground fires 52 days, all in
Feb 1–Apr 1). A liquid CFO can therefore spread on snow-covered ground through
Dec 21–Jan 31 with no calibrated ban, and the `snowCovered` band in the response is
strictly decorative.

**F-05 — the opening field can never be setback-compliant.** The canonical opening
field F-001 has parcel features `[home_yard, shed, hopper]`; `set_field_setbacks`
derives `distanceToHouseM: 25` from `home_yard`, while the house setback is 90 m. Every
`apply_manure` and `applyFinishedCompost` on F-001 therefore records `manure_runoff`
and halves efficacy, and the agent has no lever to change the distance (caller
overrides are ignored and echoed). The inspection lottery can then fine the agent for
an unavoidable breach.

**F-04 — `manage_manure action=apply` hides the result.** The handler returns
`data: { id: result.data.id }` only, while the engine result carries
`costCents: 168000`, `efficacyFactor`, `nutrients`, `finishedKg` and `lostKg`. The
agent cannot see that the application cost $1,680, that the winter/setback cut halved
efficacy, or what nutrients reached the soil. `apply_manure` by contrast returns the
full effect (`efficacyFactor`, `warnings`, `nutrientEffects`, `applicationRules`).

**F-02 — the windrow feedstock species falls back to beef.** `buildCompostPile` sets
`feedstockSpeciesId = dominantManureSpecies(state)`, which reads `herd.manureKg`. After
an application or haul has drained the pool (facility level still holds mass) the
dominant species returns `beef_cow_calf`. On a layer farm the resulting windrow then
carries the beef solid-feedlot profile (15 lb N/ton vs poultry 60) **and** switches the
winter gate off the calibrated liquid-CFO rule (`short_ton` makes
`manureWinterSpreadAssessment.applicable` false, falling back to the provisional
calendar ban). The probe confirms `feedstockSpeciesId: beef_cow_calf` after the pool is
zeroed.

**F-08 — the compost application charge is flat per acre.** `applySoilAmendment`
charges `AMENDMENT_PROFILES.compost.costCentsPerAcre = 4200`, i.e. 168,000 c for
40 acres, independent of windrow mass. A 100 kg feedstock windrow produces 55 kg
finished compost and ~0.05 kg/ha N (at efficacy 0.25), so the amendment's nutrient
value cannot pay for the $1,680 in a year without a crop to use its
`uptakeFactor`/`nitrogenCreditKgHa` credit.

**F-09 — weather authority differs between the two application paths.**
`apply_manure` calls `dailyWeather(seed, day)` (no climate regime/year), while
`applyFinishedCompost` calls `weatherForField({ ...state.climate, yearIndex ... })`.
The same winter gate can therefore disagree across a multi-year run.

## How to fix

- F-01: derive the snow proxy from the calibrated band (e.g. map `precipMm` into
  `>= minimumSnowCoverCm`, or set `minimumSnowCoverCm` to the live proxy) in one shared
  helper used by both `apply_manure` and `applyFinishedCompost`; add a band test that a
  winter precip day triggers `snow_covered_ground`.
- F-02: persist the feedstock species on the facility at fill time (or pass it into
  `buildCompostPile`) instead of re-deriving it from the drained herd pool; fall back to
  the last dominant species, not `beef_cow_calf`.
- F-05: either lower the house setback in the calibrated table or set the opening
  field's house distance to the required 90 m (or exempt the home-yard house from the
  manure house setback); at minimum expose the breach in `manage_manure status`.
- F-04: return `{ id, costCents, efficacyFactor, nutrients, finishedKg, lostKg }` from
  the `apply` handler.
- F-09: route both application paths through `weatherForField` with the session seed.

## Evidence

- `runtime-probed`: `probes/probe-compost-gates.seed1.ts` →
  `probes/probe-compost-gates.seed1.out`; winter-branch scan recorded in
  `findings-and-fixes.md` (seed 1, 365-day `manureWinterSpreadAssessment` loop).
- `source-verified`: `applyFinishedCompost`, `manureSetbackCheck`,
  `manureWinterSpreadAssessment`, `manureVarianceActive`, `issueManureVariance`,
  `dailyWeather`.
