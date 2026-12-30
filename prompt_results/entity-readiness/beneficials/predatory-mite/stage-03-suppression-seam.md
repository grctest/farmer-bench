# Stage 3 — Suppression math and the live seam

**Stage verdict: Fully functional (source-verified; runtime not re-probed).**

## Audited entity and scenario

`predatory_mite` (efficacy 0.25) on a soybean field facing
`two_spotted_spider_mite`, seed `predatory-mite-audit-2026`, ruleset
`realism_v1`, opening `standard`, horizon 365 days.

## Trace from solver to settlement

1. `src/farmbench/engine/beneficials.ts#beneficialSuppression` (line 489)
   filters active releases with `isActiveBeneficialRelease`, takes the
   strongest active release whose `targetPestIds` contains `pestId`, and
   returns `Math.max(MIN_SUPPRESSION, Math.round((1 - strongest) * 1000) / 1000)`.
   For `predatory_mite`: `max(0.4, 0.75) = 0.75` (floored, not capped).
2. `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`
   (line 464) resolves `cropRelevantPestIds(cropId)` (which pest profiles list
   the crop), optionally narrows to supplied `activePestIds`, returns `1` when
   no relevant/active guild exists, otherwise the **minimum** factor across the
   narrowed guilds.
3. `src/farmbench/engine/agronomy.ts#fieldPestSuppression` (line 870) is the
   clock-argument adapter the settlement path calls; it delegates to
   `cropRelevantBeneficialSuppression`.
4. **Live settlement callers** (both in `src/farmbench/engine/agronomy.ts`):
   - whole-field harvest settlement at line 1750, passing
     `pestProfileIdsForPressure(cropId, components, { stage, settledProfileId })`
     as `activePestIds` (`pests.ts:627`);
   - zoned harvest settlement at line 2269, passing the zone's profile id.
5. `src/farmbench/engine/agronomy.ts#fieldPestQuality` (line 1047) takes it as
   the 12th parameter `beneficialFactor` and applies
   `withBeneficials(quality) = Math.max(0, 1 - (1 - quality) * beneficialFactor)`
   at line 1086–1087 (also in the sprayed/weeded early-return branch at 1113
   and the unsprayed branch at 1129). Deterministic arithmetic:
   `quality = 0.70 → 1 - 0.30 * 0.75 = 0.775`.
6. The resulting quality is stored as `pestQuality` in the daily quality
   snapshot (`agronomy.ts:2066`, zoned `2351`) and folded by
   `phenology.ts#dailyQualityProduct` / `#seasonQualityIndex` into
   `cumulativeQuality`; harvest uses `cumulativeQuality` for test weight,
   grade and `valueFactor` (`crop-completion-harvest.ts:1381, 1468-1472,
   1559`) and for biological yield (`phenology.ts:847-867`).

`src/farmbench/engine/beneficials.ts#beneficialFieldFactor` (line 412) is the
scouting read (called from `scout_field` at `field-work.ts:799`). It is **not**
the settlement path and is not credited here.

## Provisional efficacy band and provenance

- Band: `BENEFICIAL_PROFILES.predatory_mite` → efficacy `0.25`, cost
  `2,000¢/acre`, persistence `28` days.
- Provenance id: `beneficials.ts#beneficialProvenanceId` →
  `beneficial-predatory-mite-release-band`.
- Provisional register: `src/farmbench/catalog/provisional.ts:928`
  (`beneficial-efficacy-unverified`, tolerance 25%, confidence low).
- Source register: `src/farmbench/catalog/source-register.ts:1506` (and a
  second occurrence at 1693 in the summary block).
- Visibility: observation catalogue (`observe.ts:490`) publishes `provenanceId`
  and `provisional: true`; the release result returns `provenanceId`
  (`field-work.ts:1935`); `activeBeneficialReleaseView` returns `provenanceId`
  and `provisional`.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `beneficialSuppression` is defined and used | `source-verified` | `src/farmbench/engine/beneficials.ts:489` |
| Suppression reaches `fieldPestQuality` through the stated seam | `source-verified` | `beneficials.ts#cropRelevantBeneficialSuppression` → `agronomy.ts#fieldPestSuppression` (870) → `agronomy.ts#fieldPestQuality` (1047, applied at 1086) |
| Settlement callers are whole-field and zoned harvest | `source-verified` | `agronomy.ts:1750`, `agronomy.ts:2269` |
| `beneficialFieldFactor` is only an advisory read | `source-verified` | `field-work.ts:799` (scout); no settlement caller |
| Suppression is floored, not capped | `source-verified` | `Math.max(MIN_SUPPRESSION, 1 - efficacy)` in `beneficialSuppression` (509-511) |
| Efficacy band carries provisional provenance | `source-verified` | `provisional.ts:928`; `source-register.ts:1506/1693`; `beneficials.ts:233` |
| Provenance is visible to the agent | `source-verified` | `observe.ts:490`; `field-work.ts:1935`; `activeBeneficialReleaseView` (399-403) |
| Committed tests pin suppression math and the settlement seam | `committed-artifact` | `tests/unit/engine/pest-profile-pressure-ids.test.ts`, `tests/unit/biofixes-beneficials.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | none directly (settlement consumer); the release record is written by `release_beneficials` |
| Exact schema | n/a (no new tool argument) |
| Registration / availability | n/a |
| Handler | `src/farmbench/engine/beneficials.ts#beneficialSuppression` / `#cropRelevantBeneficialSuppression` / `#beneficialFieldFactor` |
| Engine mutation | none (pure function of persisted releases + clock) |
| Scheduler / Night caller | agronomy system (night settlement) → whole-field `agronomy.ts:1750`, zoned `agronomy.ts:2269` |
| Persisted state / invariants | reads `FieldState.beneficials`; `invariants-extra.ts#assertCropAnimalCareState` (537) |
| Observation / alert | `activeBeneficialReleaseView` exposes the same factor; `beneficialExpiryAlerts` |
| Ledger / NAV settlement | suppression feeds `fieldPestQuality` → `cumulativeQuality` → yield/grade/lot value; no direct cash entry |
| Evidence class | `source-verified` |

## Resolved claim (not re-reported)

The earlier dead-settlement-path claim is resolved in current source:
`fieldPestSuppression` reaches `fieldPestQuality` through
`cropRelevantBeneficialSuppression`, and `beneficialFieldFactor` remains an
advisory view read.

## Documentation drift (Low, P-03)

`lat.md/precision-agronomy.md#Beneficial insects` still attributes the quality
scaling to `beneficialFieldFactor` and never names `fieldPestSuppression` /
`cropRelevantBeneficialSuppression` as the settlement seam. Recorded as P-03;
no runtime effect.
