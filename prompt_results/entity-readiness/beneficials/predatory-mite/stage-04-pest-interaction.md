# Stage 4 — Pest interaction

**Stage verdict: Partially functional.** For the *actual* target
(`two_spotted_spider_mite` on soybean) the suppression is source-verified to
reach `fieldPestQuality` and improve the harvested quality factor. For the
prompt's stated target (`gray_leaf_spot` on corn) the release is refused before
any charge — the interaction does not exist (P-02). No runtime probe was run.

## Audited entity and scenario

`predatory_mite` on soybean, seed `predatory-mite-audit-2026`, ruleset
`realism_v1`, opening `standard`, horizon 365 days.

## The target mismatch (source-verified)

| Item | Source value |
|---|---|
| Profile target | `BENEFICIAL_PROFILES.predatory_mite.targetPestIds` = `['two_spotted_spider_mite']` (`beneficials.ts:49`) |
| `gray_leaf_spot` host | `PEST_PROFILES.gray_leaf_spot.cropIds` = `['corn', 'corn_early']` (`pests.ts:386`) |
| `two_spotted_spider_mite` host | `PEST_PROFILES.two_spotted_spider_mite.cropIds` = `['soybean']` (`pests.ts:372`) |
| Release on corn | `beneficialTargetsCrop('predatory_mite', 'corn')` → `false` → `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts:145-147`, `448-455`) |

So the prompt's "release against gray_leaf_spot" cannot be executed, and the
`gray_leaf_spot` disease pressure is never suppressed by a `predatory_mite`
release.

## Real interaction trace (source-derived)

1. **Crop and guild.** On a soybean field with a live `predatory_mite` release,
   the non-provisional soybean profiles are `soybean_aphid`,
   `two_spotted_spider_mite`, `white_mould` and `waterhemp`
   (`cropRelevantPestIds`/`PEST_PROFILES` in `pests.ts`).
2. **Settlement input.** `pestPressureComponents` returns non-zero weed,
   insect and disease components by default (base `{weeds: 0.1, insects: 0.08,
   disease: 0.05}` plus daily growth), so
   `pestProfileIdsForPressure('soybean', components, { stage, settledProfileId })`
   includes all four soybean profiles (`pests.ts:627-658`).
3. **Suppression factor.** `cropRelevantBeneficialSuppression(field, 'soybean',
   clock, activePestIds)` computes the minimum over the pressured guilds:
   `beneficialSuppression(field, 'two_spotted_spider_mite', clock) = 0.75`,
   while `soybean_aphid`, `white_mould` and `waterhemp` return `1` → `0.75`
   (`beneficials.ts:464-486`).
4. **Quality arithmetic.** `fieldPestQuality` computes the selected-profile
   pressure (`profileForCropState` picks `soybean_aphid` on an insect-pressure
   tie because it appears first in `PEST_PROFILES`), applies its floor
   (`pestQualityFloor` = `1 - 0.2 = 0.8` for aphids), then
   `withBeneficials(q) = 1 - (1 - q) * 0.75`.
   - mid-season ~20% insect pressure: `q = 0.8` → `1 - 0.2 * 0.75 = 0.85`
     (+0.05 pest quality);
   - at the 30% spider-mite max-loss floor: `0.70` → `0.775`.
   The code (`withBeneficials`) is `agronomy.ts:1085-1087`.
5. **Consumption.** `pestQuality` is stored per tick (`agronomy.ts:2066`,
   zoned `2351`) and becomes one of six daily-quality categories
   (`phenology.ts#dailyQualityProduct`). It:
   - lifts `seasonQualityIndex` / `stand.cumulativeQuality` (used for harvest
     test weight, grade bands and `valueFactor` at
     `crop-completion-harvest.ts:1381, 1468-1552`);
   - affects biological yield only when `pestQuality` is the binding minimum in
     `dailyGrowthSufficiency` (`phenology.ts:1064`).
6. **Control field.** `beneficialSuppression` is computed per `FieldState`; a
   sibling field with no `beneficials` record returns `1` from
   `cropRelevantBeneficialSuppression`, so the treatment is field-local and a
   no-release field is an exact control.

## Materiality caveats (source arithmetic)

- Releasing on a soybean stand with **no** insect pressure still returns a
  0.75 factor if the pressure components are non-zero, because the
  `pestProfileIdsForPressure` filter checks `> 0` on the guild component, not
  whether the guild is above threshold. A release can therefore show a
  suppression factor on a low-pressure field; the actual quality change is
  `(1 - q) * 0.25`.
- The crop-wide factor is the minimum over pressured guilds, so a release
  targeting one pressured insect guild also discounts the *settled* profile's
  quality when the settled profile is a different pest. This is the documented
  intent of `pestProfileIdsForPressure` (`pests.ts:624-626`: "beneficial
  settlement must credit a release targeting any pressured guild") — recorded
  as design behaviour, not a finding.
- No runtime probe was executed; these are deterministic arithmetic
  implications from source, not evidence that the dispatch path succeeds.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `predatory_mite` targets `two_spotted_spider_mite`, not `gray_leaf_spot` | `source-verified` | `beneficials.ts:49`; `pests.ts:368, 382` |
| Release on corn is refused | `source-verified` | `beneficials.ts#beneficialTargetsCrop` (448) called at 145 |
| Suppression factor is 0.75 for the target | `source-verified` | `beneficials.ts#beneficialSuppression` (489) |
| Factor reaches `fieldPestQuality` from the settlement callers | `source-verified` | `agronomy.ts:1750` and `:2269` → `fieldPestSuppression` (870) → `fieldPestQuality` (1047) |
| Quality formula is `1 - (1 - q) * factor` | `source-verified` | `agronomy.ts:1085-1087` |
| Quality reaches harvest quality/grade and yield | `source-verified` | `agronomy.ts:2066`; `phenology.ts:847-867, 1064`; `crop-completion-harvest.ts:1381, 1468-1552` |
| Suppression is field-local (control field unaffected) | `source-verified` | `beneficialSuppression` reads only its `field` argument |
| Committed test pins whole-crop pressure filtering | `committed-artifact` | `tests/unit/engine/pest-profile-pressure-ids.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` writes the record; `scout_field` reads `pestQuality`/`beneficialReleases` |
| Exact schema | same as stage 2 |
| Registration / availability | same as stage 2 |
| Handler | `field-work.ts#release_beneficials` (1876); `scout_field` (708) |
| Engine mutation | `beneficials.ts#releaseBeneficials`; `agronomy.ts#fieldPestQuality` (pure) |
| Scheduler / Night caller | agronomy night settlement (`agronomy.ts:1750`, `:2269`) |
| Persisted state / invariants | `field.cropQuality.pestQuality`; `cropStand.cumulativeQuality`; `invariants-extra.ts#assertCropAnimalCareState` |
| Observation / alert | `scout_field` returns `pestQuality` and active releases; `beneficialExpiryAlerts` |
| Ledger / NAV settlement | lot yield × price via `harvestToInventory` (quality drives `valueFactor`) |
| Evidence class | `source-verified` |
