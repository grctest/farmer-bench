# Stage 8 — Beneficial and wildlife interaction (`waterhemp`)

**Verdict: fully functional (with an expected no-target result for weeds).** Gates: **E** pass, **R** pass, **X** pass, **F** pass, **O** pass, **S** pass, **P** n/a.
Evidence class: **source-verified**; no runtime probe.

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 8.1 | Live suppression path is `cropRelevantBeneficialSuppression`, called by `agronomy.ts#fieldPestSuppression` with `activePestIds` narrowed to the pressured profiles | source-verified | `beneficials.ts#cropRelevantBeneficialSuppression` (331–353), `#beneficialSuppression` (356–379); `agronomy.ts#fieldPestSuppression` (844–862), call at 1715–1741 |
| 8.2 | `beneficialFieldFactor` is the scouting/advisory helper (`scout_field` passes it into a quality *read*, not settlement) | source-verified | `beneficials.ts#beneficialFieldFactor` (279–299); `field-work.ts:790–794` |
| 8.3 | `wildlifeFieldFactor` is an optional trailing multiplier on the same `fieldPestQuality`, neutral (1) without the seam | source-verified | `wildlife.ts#wildlifeFieldFactor`; `agronomy.ts:1742`, `fieldPestQuality` arg at 1034 and 1062–1063 |
| 8.4 | No beneficial profile targets `waterhemp`: targets are soybean aphid, corn rootworm and two-spotted spider mite only | source-verified | `beneficials.ts#BENEFICIAL_PROFILES` (21–54) |
| 8.5 | Because active pest ids are narrowed to waterhemp, a beneficial release cannot claim a weed-suppression benefit; `beneficialSuppression` returns 1 | source-verified | `agronomy.ts:1723–1741`, `beneficials.ts#cropRelevantBeneficialSuppression` (338–346) |
| 8.6 | `economicThresholdPressure` is shared with the vertebrate control decision/floor | source-verified | `wildlife.ts#economicThresholdForSpecies` (320–337), callers 379/522 |
| 8.7 | `release_beneficials` is provider-visible and refuses a crop with no targeted guild before cash moves | source-verified | `field-work.ts:1724`; `beneficials.ts#beneficialTargetsCrop` (315–322), `#releaseBeneficials` (129+) |

## Complete trace

- **Public tool/action and schema**: `release_beneficials` (`field_work`), `scout_wildlife`/`install_wildlife_control`/`get_wildlife_status` (wildlife group), `scout_field` read. [source-verified]
- **Registration and availability predicate**: single registrations; `lat.md/tool-catalog.md:21` documents the wildlife group; none is a placeholder. [source-verified]
- **Handler**: `releaseBeneficials` posts cash and stores a capped dated record; `fieldPestSuppression` derives the live factor at the agronomy tick. [source-verified]
- **Engine mutation**: `field.beneficials` records; `fieldPestQuality` multiplies `(1 - (1-quality) × factor)`; wildlife multiplies `quality × wildlifeFactor`. [source-verified]
- **Scheduler/Night caller**: `agronomy.ts:1715–1742` on every tick; beneficial releases expire by `isActiveBeneficialRelease` against the clock. [source-verified]
- **Persisted state and invariants**: active release cap `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`, `MIN_SUPPRESSION = 0.4`, unique release ids; wildlife seam optional. [source-verified]
- **Observation/alert**: `scout_field.data.beneficialReleases` = `activeBeneficialReleaseView`; `lat.md/precision-agronomy.md:69` documents id/days-remaining/settlement-suppression disclosure. [source-verified]
- **Ledger/NAV settlement**: release purchase debits cash at published cost; no phantom weed benefit because no beneficial targets waterhemp. [source-verified]

## Scope note

The prompt asks that wildlife/beneficials interact with "the same pressure"; they do so as trailing multipliers on `agronomy.ts#fieldPestQuality`, which is the same pressure product that waterhemp enters. A beneficial release **cannot** suppress waterhemp because no published beneficial targets a weed — this is expected biology, **not** a finding. `beneficialFieldFactor` is correctly advisory in `scout_field`.

No stage-8 finding.
