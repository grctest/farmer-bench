# Stage 4 — Pest interaction

**Verdict: Fully functional on source (runtime not re-probed).**

## Audited entity and scenario

`lady_beetle` (0.35 efficacy) against `soybean_aphid` on soybean; a second
soybean field without a release is the control. Probe coordinates:
seed `lady-beetle-audit-2026`, ruleset `realism_v1`, opening `standard`,
horizon 365 days.

## Does a live release reduce soybean aphid pressure?

Yes on the source path, provided the pest guild is actually pressured and the
stand is in a susceptible stage:

1. `lady_beetle.targetPestIds = ['soybean_aphid']`, and `soybean_aphid` is a
   non-provisional insect profile with `cropIds: ['soybean']`,
   `maxYieldLossPct: 0.2`, `susceptibleStages: ['vegetative','flowering']`
   (`src/farmbench/engine/pests.ts:354`).
2. Harvest settlement computes `pestProfileIdsForPressure` for the crop and
   passes those ids to `fieldPestSuppression` (`agronomy.ts:1750`, and the
   zoned path at `2269`). `pestProfileIdsForPressure` only includes profiles
   whose kind currently carries positive pressure, and always retains the
   settled profile id (`pests.ts:627`).
3. `cropRelevantBeneficialSuppression` returns `1` when the active pest set
   contains no guild that the beneficial targets; when it does match, it
   returns the floored suppression (`0.65` for `lady_beetle`).
4. `fieldPestQuality` multiplies pest damage by the factor:
   `quality = 1 - (1 - quality) * 0.65` (line 1086–1087). For an unsprayed
   stand whose pest quality floor is `0.8` (20% max yield loss), this raises
   the quality to `0.87` (13% loss).
5. The daily quality product feeds `cumulativeQuality` in
   `src/farmbench/engine/phenology.ts#dailyQualityProduct` /
   `seasonQualityIndex`, and harvest derives yield from
   `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts`,
   flower mirror at line 1567). A better cumulative quality therefore lifts
   harvested yield (and the associated lot valuation) rather than a
   disconnected display variable.

## Effect survives a second-field control

Every settlement call is per-field: the whole-field loop iterates
`state.fields` and passes `field` into `fieldPestSuppression`. A control field
with no `beneficials` receives `1` from `beneficialSuppression` (strongest = 0),
so its `fieldPestQuality` is identical to the no-release baseline. There is no
crop-wide or farm-wide release multiplier.

## Caveats and limits (not defects)

- Suppression only applies while the stand is in a susceptible stage and an
  insect guild carries positive pressure. A release on a mature or
  low-pressure stand has no settlement effect.
- `soybean_aphid` and `two_spotted_spider_mite` can both be pressured on
  soybean; the min over the pressured guilds means a mite-active field is
  only suppressed on the aphid if the aphid guild is also in the active set.
  That is correct guild isolation (covered by
  `tests/unit/final-pest-economy.test.ts`, committed artifact).
- `withBeneficials` runs after the spray reset; when a spray resets pest
  quality to 1, the beneficial adds nothing (no double credit).

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Target pest is a non-provisional soybean pest with a 20% loss ceiling | `source-verified` | `src/farmbench/engine/pests.ts#PEST_PROFILES.soybean_aphid` (line 354) |
| Beneficial factor is passed into settlement | `source-verified` | `agronomy.ts:1750`, `2269` → `fieldPestQuality` |
| Benefit is applied as `1 - (1 - quality) * factor` | `source-verified` | `agronomy.ts:1086-1087` |
| Quality feeds yield via cumulative quality | `source-verified` | `phenology.ts#dailyQualityProduct`; `crop-completion.ts` |
| Control field is unaffected | `source-verified` | per-field call in `agronomy.ts` settlement loop; `beneficialSuppression` returns 1 with no active target |
| Guild isolation tested | `committed-artifact` | `tests/unit/final-pest-economy.test.ts`, `tests/unit/biofixes-beneficials.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` writes the release; `scout_field` reads the observed effect |
| Exact schema | release schema as in stage 2; scouting takes `fieldId`/`field_id` and optional `zoneId` |
| Registration / availability | `release_beneficials` (M/A/E, field_work); `scout_field` (`*`, field_work) |
| Handler | `field-work.ts#fieldWorkToolEntries`; settlement math in `agronomy.ts#fieldPestQuality` |
| Engine mutation | none beyond the release record; `fieldPestQuality` is a pure read of state + seeded weather/pressure |
| Scheduler / Night caller | harvest work-order completion (`crop-completion` → agronomy harvest settlement) |
| Persisted state / invariants | `field.beneficials`; quality history and `cumulativeQuality` on the stand |
| Observation / alert | `scout_field` `pestQuality`/`expectedLossPct`; field `beneficialReleases` |
| Ledger / NAV settlement | harvested lot quantity and value flow to inventory and later sales; no direct ledger posting from suppression |
| Evidence class | `source-verified`; effect size not runtime-probed |

## Runtime note

No fixed-seed dispatcher probe was executed. Source derivation proves the
seam and the shape of the effect; it does not prove a particular seed's
aphid pressure or the realised yield delta. That residual is the stage-8
economic question.

