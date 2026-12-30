# Stage 8 — Beneficial and wildlife interaction

## Scope

Verify `beneficialSuppression`/`cropRelevantBeneficialSuppression` (the live path) and `wildlifeFieldFactor` interact with the same pressure, and that the documented `beneficialFieldFactor` scouting helper is correctly treated as advisory rather than settlement.

## Verdict: Fully functional (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Live beneficial suppression | `beneficials.ts#cropRelevantBeneficialSuppression` (464) | source-verified | pass — narrows to crop-relevant guilds and the active-pest ids; returns 1 when no active release |
| Guild-targeted suppression | `beneficials.ts#beneficialSuppression` (489) | source-verified | pass — only releases whose `targetPestIds` include the pest id reduce the factor; floored at `MIN_SUPPRESSION` 0.4 |
| Live caller | `agronomy.ts#fieldPestSuppression` (870) → `fieldPestQuality(..., beneficialFactor)` (1694–1755) | source-verified | pass — passed as a multiplier, so active releases raise pest quality |
| Zoned caller | `agronomy.ts:2269` | source-verified | pass |
| `beneficialFieldFactor` advisory | `beneficials.ts:412` | source-verified | pass — only caller `scout_field` (`field-work.ts:799`) for the scouting readout; not used at settlement |
| Release purchase / persistence | `beneficials.ts#releaseBeneficials` + `release_beneficials` tool (`field-work.ts:1876`) | source-verified | pass — paid, bounded, target-gated before charge (`beneficialTargetsCrop`), expired by `isActiveBeneficialRelease` |
| Beneficial targeting `fusarium_head_blight` | `beneficials.ts#BENEFICIAL_PROFILES` / `#cropRelevantPestIds('winter_wheat')` | source-verified | **none** — every published `targetPestIds` is an insect (`soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite`); `cropRelevantBeneficialSuppression` returns 1 and `release_beneficials` refuses `INCOMPATIBLE_BENEFICIAL` for wheat/barley (finding F-08 note) |
| Wildlife settlement factor | `wildlife.ts#wildlifeFieldFactor` (595) | source-verified | pass — called in `agronomy.ts:1766` and fed into `fieldPestQuality`; returns 1 when the `WildlifeFieldState` seam is absent |
| Wildlife economics floor | `wildlife.ts:419` | source-verified | pass — uses `economicThresholdPressure` |
| Wildlife alerts | `wildlife.ts` → `observe-views.ts:7609` (mapped advisory) | source-verified | pass — alerts are tagged `advisory-projection` / `settlementInput:false` |

## Operational trace

- **Public tool/action + schema:** `release_beneficials` (`field_work`, phase `M/A/E`), required alternatives `[fieldId|field_id]`, `[beneficialId|beneficial_id]`; `install_wildlife_control` and `scout_field` for wildlife.
- **Handler:** `field-work.ts:1876` → `beneficials.ts#releaseBeneficials`.
- **Engine mutation:** posts the purchase to the ledger, decrements an input lot if present, appends a bounded `field.beneficials` release record.
- **Scheduler / Night caller:** active releases expire by clock in `isActiveBeneficialRelease`; the agronomy tick consumes them via `fieldPestSuppression`.
- **Persisted state:** `field.beneficials[]`; `assertStateInvariants`.
- **Observation / alert:** `activeBeneficialReleaseView` in scouting; `beneficialExpiryAlerts` in the observation tail.
- **Ledger / NAV:** `releaseBeneficials` posts cost; the NAV sees the purchase and the resulting quality.
- **Exact source symbol:** `beneficials.ts#beneficialSuppression`, `#cropRelevantBeneficialSuppression`, `#beneficialFieldFactor`; `wildlife.ts#wildlifeFieldFactor`.
- **Evidence class:** `source-verified`.

## Assessment

The live path is `cropRelevantBeneficialSuppression` (via `fieldPestSuppression`); `beneficialFieldFactor` is correctly advisory-only. `wildlifeFieldFactor` returns exactly 1 without an opt-in wildlife seam, so it cannot perturb standard head-blight settlement.
