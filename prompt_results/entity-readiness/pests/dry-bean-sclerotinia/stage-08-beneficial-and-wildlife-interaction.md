# Stage 8 — Beneficial and wildlife interaction

Verdict: **fully functional**, with the honest note that the beneficial path is
vacuous for this disease (no beneficial targets a disease guild). Source-verified.

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `beneficialFieldFactor`, `wildlifeFieldFactor`, `release_beneficials`, `install_wildlife_control` |
| Reachable | pass (beneficial vacuous) | `beneficialTargetsCrop` refuses a release on dry_bean/sunflower because no profile targets `dry_bean_sclerotinia`; no money is charged on refusal |
| Executed | pass | live path `fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `fieldPestQuality`; wildlife factor trailing in same call |
| Effective | pass | `wildlifeFieldFactor` multiplies quality (crow exposure on sunflower); beneficial factor is 1 for this disease |
| Observable / recoverable | pass | `activeBeneficialReleaseView`, `get_wildlife_status`, alerts with enabling tools |
| Settled / durable | pass | beneficial release posts ledger once; wildlife controls persist on field |
| Repeatable / economical | pass (static) | inactive/expired releases excluded; winter kill frees next-season cap |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| Live suppression path | `agronomy.ts#fieldPestSuppression` lines 844–862 calls `beneficials.ts#cropRelevantBeneficialSuppression` | source-verified |
| `beneficialSuppression` shares `MIN_SUPPRESSION = 0.4` with `beneficialFieldFactor` | `beneficials.ts:63`, `:298`, `:378` | source-verified |
| Live caller narrows guilds to pressured profiles | `agronomy.ts:1715–1741` uses `pestProfileIdsForPressure` (or settled profile) as `activePestIds` | source-verified |
| `beneficialFieldFactor` is advisory/read-only | callers: `beneficials.ts#activeBeneficialReleaseView:271` and `field-work.ts#scout_field:790` — neither posts settlement | source-verified |
| No beneficial targets `dry_bean_sclerotinia` | `beneficials.ts#BENEFICIAL_PROFILES` lines 21–54 target only `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite`; `cropRelevantPestIds('dry_bean'/'sunflower')` = `['dry_bean_sclerotinia']` only | source-verified |
| `wildlifeFieldFactor` is the live trailing factor | `agronomy.ts:1742` passes it into `fieldPestQuality` multiplications at lines 1062–1063 and 1101–1107 | source-verified |
| Sunflower bird exposure reaches lot grade/quantity | `crop-completion-harvest.ts:1243–1253` (`birdDamagePctForExposure`) and `:1289–1290` (`birdGrade`) | source-verified |
| `economicThresholdPressure` also prices vertebrate control | `wildlife.ts#economicThresholdForSpecies` lines 320–337 (Stage 5) | source-verified |

## Complete trace

- **Public tool / action & schema:** `release_beneficials` (`field_work`, order ~1724
  in `field-work.ts`) and `scout_wildlife` / `install_wildlife_control` /
  `get_wildlife_status` (`wildlife.ts#wildlifeToolEntries`). Args validated and
  aliases normalized at the dispatcher boundary.
- **Registration & availability:** single registration per tool; `release_beneficials`
  is recognized in `registry.ts:563` with required-argument alternatives.
- **Handler:** `beneficials.ts#releaseBeneficials` lines 129–217 refuses incompatible
  crop before any ledger write; posts `crop_protection`/`cash` once and consumes one
  matching inventory lot when present.
- **Engine mutation:** field `beneficials` record; wildlife control/observation seam;
  no mutation when the crop has no targeted guild.
- **Scheduler / Night caller:** agronomy tick consumes suppression/wildlife factors;
 winter kill / expiry handled by `isActiveBeneficialRelease`.
- **Persisted state / invariants:** field beneficial records, wildlife controls;
  `state/invariants-extra.ts` validates those seams where they exist.
- **Observation / alert:** `activeBeneficialReleaseView` with
  `enablingTool: 'release_beneficials'`; `wildlifeAlerts`; `get_wildlife_status`.
- **Ledger / NAV:** release debit/credit; wildlife control install charge; no
  unpriced suppression.
- **Exact symbols:** `engine/beneficials.ts#beneficialSuppression`,
  `#cropRelevantBeneficialSuppression`, `#MIN_SUPPRESSION`, `#beneficialFieldFactor`;
  `engine/wildlife.ts#wildlifeFieldFactor`, `#economicThresholdForSpecies`;
  `engine/agronomy.ts#fieldPestSuppression`.

## Findings referenced

- None. The absence of a Sclerotinia-targeting beneficial is biologically plausible
  and is **not** reported as a defect; the audit only asserts that the documented
  `beneficialFieldFactor` is advisory and that the live path is the one wired into
  `fieldPestQuality`.
