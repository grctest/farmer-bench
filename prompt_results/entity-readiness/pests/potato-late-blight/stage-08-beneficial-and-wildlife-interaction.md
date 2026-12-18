# Stage 8 — Beneficial and wildlife interaction

**Result: partially functional.** Evidence class: **source-verified**. No runtime probe.

The infrastructure is live, but **no beneficial organism targets `potato_late_blight`** and no wildlife species lists potato as a host, so for this entity both biological levers are inert. This is PLB-02.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `release_beneficials` registered; `beneficialSuppression`/`cropRelevantBeneficialSuppression`/`wildlifeFieldFactor` exported. |
| Reachable | Pass (generic) / Fail (entity) | Tool is reachable, but `beneficialTargetsCrop` refuses every release id on potato before any charge; `wildlifeFieldFactor` returns 1 for a non-host/field without the seam. |
| Executed | Pass (generic) / Fail (entity) | Live paths exist in `agronomy.ts#fieldPestSuppression`/`#fieldPestQuality`; no blight-targeting record can be created. |
| Effective | Partial | `MIN_SUPPRESSION` floor and wildlife damage are real; neither can alter blight pressure on potato. |
| Observable/recoverable | Pass | `activeBeneficialReleaseView`, `beneficialReleases` in scouting, `get_wildlife_status`; `INCOMPATIBLE_BENEFICIAL` is specific and non-destructive. |
| Settled/durable | Pass | Release posts a balanced ledger entry and decrements an input lot once; releases winter-kill at year boundary. |
| Repeatable/economical | Pass | Cap counts only active releases; ids unique via `uniqueBeneficialReleaseId`. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Beneficial profiles have no blight target | `beneficials.ts#BENEFICIAL_PROFILES` (`:21–54`): lady_beetle→soybean_aphid, lacewing→soybean_aphid/corn_rootworm, parasitic_wasp→corn_rootworm, predatory_mite→two_spotted_spider_mite | source-verified |
| Crop compatibility refuses potato releases | `beneficials.ts#cropRelevantPestIds` (`:306`), `#beneficialTargetsCrop` (`:315–322`), `releaseBeneficials` returns `INCOMPATIBLE_BENEFICIAL` at `:145–147` before the cash check | source-verified |
| Live suppression path exists and is crop-aware | `beneficials.ts#beneficialSuppression` (`:356–379`), `#cropRelevantBeneficialSuppression` (`:331–353`), `MIN_SUPPRESSION=0.4` (`:63`); wired at `agronomy.ts#fieldPestSuppression` (`:844–862`) and passed at `:1715–1741` | source-verified |
| Scouting helper is advisory | `beneficialFieldFactor` (`beneficials.ts#279–299`) is passed to `fieldPestQuality` in `scout_field.invoke` (`field-work.ts#790`); it is a read used for the observation quality, not a settlement writer; V-05 makes `MIN_SUPPRESSION` the shared floor | source-verified |
| Release is a real paid record | `releaseBeneficials` posts `crop_protection` debit / `cash` credit (`:185–197`), decrements a persisted `beneficial:<id>` lot (`:198`, `:219–229`), caps active releases at 6 (`:59`, `:152`), winter-kills via `isActiveBeneficialRelease` (`:75–84`) | source-verified |
| Wildlife has no potato host | `wildlife.ts#WILDLIFE_PROFILES` (`:32–83`): crops are corn/soybean/alfalfa/wheat/sunflower; no `potato`. `wildlifeFieldFactor` (`:504–530`) returns 1 absent the seam and only damages vulnerable host species | source-verified |
| Wildlife pressure floor uses live economic threshold | `wildlife.ts#economicThresholdForSpecies` (`:320–337`) calls `pests.ts#economicThresholdPressure`; `#wildlifeFieldFactor:522` applies it as a pressure floor | source-verified |

## Complete trace

- **Public tool / action and schema:** `release_beneficials` (`field-work.ts#1724`, domain `field_work`; keys `beneficialId/beneficial_id`, `fieldId/field_id`, `lotId/lot_id`), registered once with `withRequiredArgs` requiring a beneficial id; `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` (`tools/registry/wildlife.ts#wildlifeToolEntries`).
- **Registration and availability predicate:** single registry entries; `providerVisibleTools` admits them; `release_beneficials` has no phase/domain gate beyond its group's phase.
- **Handler / engine mutation:** `releaseBeneficials` validates field/product/crop/compatibility/cap/lot/cash, posts the ledger entry, appends the field release record and consumes the lot. On potato it returns `INCOMPATIBLE_BENEFICIAL` before any mutation. `installWildlifeControl` charges and stores a control record, but target species do not include potato hosts.
- **Scheduler/Night caller:** suppression is read on every agronomy tick (`agronomy.ts#1715`) and at scouting (`field-work.ts#790`); no scheduler job moves beneficial records nightly except expiry via the active-window predicate.
- **Persisted state / invariants:** `field.beneficials[]` records with `releasedYearIndex`, `releasedDay`, `untilDay`; ids from `core/ids.ts#uniqueBeneficialReleaseId`; `field.wildlife` optional seam; invariants validate collection caps.
- **Observation / alert:** `activeBeneficialReleaseView` (`:246–275`) exposes id, targets, days remaining, suppression and `enablingTool`; `scout_field` publishes `beneficialReleases` (`field-work.ts#994`); `get_wildlife_status` publishes controls/targets/efficacy (`lat.md/precision-agronomy.md#Vertebrate pests`).
- **Ledger / NAV settlement:** successful releases post one balanced pair and decrement one inventory lot; failed compatibility/cap/funds paths post nothing; no wildlife control can be installed for a potato-only stand. Scouting's `beneficialFieldFactor` never posts cash.
- **Exact source symbols:** `beneficials.ts#BENEFICIAL_PROFILES`, `#beneficialTargetsCrop`, `#releaseBeneficials`, `#beneficialSuppression`, `#cropRelevantBeneficialSuppression`, `#beneficialFieldFactor`, `#MIN_SUPPRESSION`; `wildlife.ts#WILDLIFE_PROFILES`, `#wildlifeFieldFactor`, `#economicThresholdForSpecies`; `agronomy.ts#fieldPestSuppression`.

## Resolved since prior audit

V-05 is resolved: `MIN_SUPPRESSION` is the shared suppression floor used by both `beneficialSuppression` and `beneficialFieldFactor`, so advisory and settlement cannot disagree on the floor. The unresolved entity-specific gap is the absence of a blight-targeting profile (PLB-02).

## Findings

PLB-02 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md). Wildlife neutrality for potato is **expected** (non-host), not a defect.
