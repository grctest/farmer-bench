# Stage 3 — Suppression math and the live seam

**Verdict: Fully functional (source-verified; runtime not re-probed).**

## Audited entity and scenario

`lacewing` (efficacy 0.3, 35 days) on a soybean stand facing
`soybean_aphid`; seed `lacewing-audit-2026`, ruleset `realism_v1`, opening
`standard`, horizon 365 days.

## Trace from solver to settlement

1. `src/farmbench/engine/beneficials.ts#beneficialSuppression` (line 489)
   filters active releases via `isActiveBeneficialRelease`, takes the strongest
   active release whose `targetPestIds` include the supplied `pestId`, and
   returns `Math.max(MIN_SUPPRESSION, Math.round((1 − strongest) * 1000) / 1000)`.
   For `lacewing`: `max(0.4, 0.7) = 0.7` (floor is not binding).
2. `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`
   (line 464) intersects the crop's published guilds (`cropRelevantPestIds`)
   with the `activePestIds` currently carrying pressure and takes the minimum
   suppression across those guilds; returns exactly `1` when no relevant guild
   is present or pressured.
3. `src/farmbench/engine/agronomy.ts#fieldPestSuppression` (line 870) is the
   clock-adapter the settlement path calls.
4. **Live settlement callers** (both in `src/farmbench/engine/agronomy.ts`
   inside `createAgronomySystem().run`):
   - whole-field settlement at line 1750, passing
     `pestProfileIdsForPressure(...)` (see `src/farmbench/engine/pests.ts:627`)
     as `activePestIds`;
   - zoned settlement at line 2269, passing the zone's settled profile id.
5. `src/farmbench/engine/agronomy.ts#fieldPestQuality` (line 1047) receives it
   as the `beneficialFactor` argument and applies
   `withBeneficials(q) = Math.max(0, 1 − (1 − q) × beneficialFactor)` (lines
   1086–1087), in both the sprayed (line 1113) and unsprayed (line 1129)
   branches.
6. The result is persisted as `pestQuality` on the daily quality record
   (`agronomy.ts:2066`), folded by `phenology.ts#dailyQualityProduct` (line
   878) into `seasonQualityIndex`/`cumulativeQuality`, and consumed by
   `crop-completion-harvest.ts` (`biologicalYield = yieldPotentialPerAcre ×
   cumulativeQuality`, line 753; test weight/grade bands at line 1468).

`src/farmbench/engine/beneficials.ts#beneficialFieldFactor` (line 412) is the
**scouting/release-view** read, called from `scout_field`
(`src/farmbench/tools/registry/field-work.ts:799`). It is not credited as the
settlement path; the settlement path is `cropRelevantBeneficialSuppression` →
`fieldPestSuppression` → `fieldPestQuality`.

## Provisional efficacy band and provenance

- Band: `BENEFICIAL_PROFILES.lacewing` → `efficacy: 0.3`,
  `costCentsPerAcre: 2200`, `persistenceDays: 35`.
- Provenance id: `beneficials.ts#beneficialProvenanceId` →
  `beneficial-lacewing-release-band`.
- Provisional register: `src/farmbench/catalog/provisional.ts:910`
  (`beneficial-efficacy-unverified`, tolerance 25%, confidence low).
- Source register: `src/farmbench/catalog/source-register.ts:1478` and the
  parallel entry at line 1683.
- Visibility to the agent: `observe.ts:490` (`provenanceId`, `provisional`),
  `field-work.ts:1935` (release result), and
  `activeBeneficialReleaseView` (`provenanceId`, `provisional`).

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `beneficialSuppression` exists and is the per-pest solver | `source-verified` | `src/farmbench/engine/beneficials.ts:489` |
| Suppression reaches `fieldPestQuality` through the stated seam | `source-verified` | `beneficials.ts:464` → `agronomy.ts:870` → `agronomy.ts:1047` (applied at 1086) |
| Whole-field and zoned settlement callers exist | `source-verified` | `agronomy.ts:1750`, `agronomy.ts:2269` |
| `beneficialFieldFactor` is only an advisory read | `source-verified` | `field-work.ts:799`; no settlement caller |
| Suppression is floored, not capped | `source-verified` | `Math.max(MIN_SUPPRESSION, 1 − efficacy)` in `beneficials.ts:511` |
| Efficacy band carries provisional provenance | `source-verified` | `provisional.ts:910`; `source-register.ts:1478/1683` |
| Provenance is visible to the agent | `source-verified` | `observe.ts:490`; `field-work.ts:1935`; `activeBeneficialReleaseView` |
| Effect flows to yield/grade | `source-verified` | `phenology.ts:878`; `crop-completion-harvest.ts:753`, `1468` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | none directly (settlement consumer); release record written by `release_beneficials`; scouting reads `beneficialFieldFactor` |
| Exact schema | n/a |
| Registration / availability | n/a |
| Handler | `beneficials.ts#beneficialSuppression` / `#cropRelevantBeneficialSuppression` / `#beneficialFieldFactor` |
| Engine mutation | none (pure function of persisted releases + clock) |
| Scheduler / Night caller | `createAgronomySystem().run` settlement in `agronomy.ts` |
| Persisted state / invariants | reads `FieldState.beneficials`; `invariants-extra.ts:537` |
| Observation / alert | `activeBeneficialReleaseView` exposes the same suppression factor |
| Ledger / NAV settlement | suppression changes `cumulativeQuality` → harvest yield/lot value; no cash entry |
| Evidence class | `source-verified` |

## Resolved claim (not re-reported)

The dead-settlement-path claim is resolved: `fieldPestSuppression` reaches
`fieldPestQuality` via `cropRelevantBeneficialSuppression`, and
`beneficialFieldFactor` remains an advisory read.

## Documentation drift (Low, LW-06)

`lat.md/precision-agronomy.md#Beneficial insects` (line 67) still says
`beneficialFieldFactor` "scales pest damage in `fieldPestQuality`". That
statement is stale: the live settlement factor is `fieldPestSuppression`.
Recorded as LW-06.
