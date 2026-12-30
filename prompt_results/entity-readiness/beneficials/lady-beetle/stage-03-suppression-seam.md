# Stage 3 — Suppression math and the live seam

**Verdict: Fully functional (source-verified; runtime not re-probed).**

## Audited entity and scenario

`lady_beetle` (efficacy 0.35) on a soybean stand facing `soybean_aphid`,
seed `lady-beetle-audit-2026`, ruleset `realism_v1`, opening `standard`,
horizon 365 days.

## Trace from solver to settlement

1. `src/farmbench/engine/beneficials.ts#beneficialSuppression` (line 489)
   filters active releases by `isActiveBeneficialRelease`, takes the strongest
   active release targeting the supplied `pestId`, and returns
   `Math.max(MIN_SUPPRESSION, Math.round((1 - strongest) * 1000) / 1000)`.
   For `lady_beetle` this is `max(0.4, 0.65) = 0.65`.
2. `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`
   (line 464) narrows to guilds relevant to the crop (and, when supplied, the
   guilds currently carrying pressure), returning `1` when no relevant guild
   is pressured or no target matches.
3. `src/farmbench/engine/agronomy.ts#fieldPestSuppression` (line 870) is the
   clock-argument adapter the settlement path calls.
4. **Live settlement callers** (both in `src/farmbench/engine/agronomy.ts`):
   - whole-field harvest settlement at line 1750, passing
     `pestProfileIdsForPressure(...)` as `activePestIds`;
   - zoned harvest settlement at line 2269, passing the zone's profile id.
5. `src/farmbench/engine/agronomy.ts#fieldPestQuality` (line 1047) receives it
   as the `beneficialFactor` argument (13th parameter) and applies
   `withBeneficials(quality) = Math.max(0, 1 - (1 - quality) * beneficialFactor)`
   at line 1086–1087 (also used in the sprayed branch at line 1113 and the
   unsprayed branch at line 1129).
6. The resulting quality is stored as `pestQuality` in the daily quality
   snapshot (`agronomy.ts:2066`) and folded into
   `phenology.ts#dailyQualityProduct` and `seasonQualityIndex`; the harvest
   path derives biological yield from `yieldPotentialPerAcre × cumulativeQuality`.

`src/farmbench/engine/beneficials.ts#beneficialFieldFactor` (line 412) is the
scouting/release-view read (called from `scout_field` at
`field-work.ts:799`). It is **not** the settlement path and is not credited as
such here.

## Provisional efficacy band and provenance

- Band: `BENEFICIAL_PROFILES.lady_beetle` → `efficacy 0.35`,
  `costCentsPerAcre 1800`, `persistenceDays 30`.
- Provenance id: `beneficials.ts#beneficialProvenanceId` → `beneficial-lady-beetle-release-band`.
- Provisional register: `src/farmbench/catalog/provisional.ts:901`
  (`beneficial-efficacy-unverified`, tolerance 25%, confidence low).
- Source register: `src/farmbench/catalog/source-register.ts:1464` with a
  matching second entry at line 1678.
- Visibility: the observation catalogue (`observe.ts:490`) publishes
  `provenanceId` and `provisional: true`; the release result returns
  `provenanceId`; `activeBeneficialReleaseView` returns `provenanceId` and
  `provisional`.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `beneficialSuppression` is defined and used | `source-verified` | `src/farmbench/engine/beneficials.ts:489` |
| Suppression reaches `fieldPestQuality` through the stated seam | `source-verified` | `beneficials.ts#cropRelevantBeneficialSuppression` → `agronomy.ts#fieldPestSuppression` (line 870) → `agronomy.ts#fieldPestQuality` (line 1047, applied at 1086) |
| Settlement callers are whole-field and zoned harvest | `source-verified` | `agronomy.ts:1750`, `agronomy.ts:2269` |
| `beneficialFieldFactor` is only an advisory read | `source-verified` | `field-work.ts:799` (scout) and no settlement caller |
| Suppression is floored, not capped | `source-verified` | `Math.max(MIN_SUPPRESSION, 1 - efficacy)` in `beneficialSuppression` |
| Efficacy band carries provisional provenance | `source-verified` | `provisional.ts:901`, `source-register.ts:1464/1678`, `beneficials.ts:233` |
| Provenance is visible to the agent | `source-verified` | `observe.ts:490`, `field-work.ts:1935`, `activeBeneficialReleaseView` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | none directly — settlement consumer; the release record is written by `release_beneficials`; scouting reads `beneficialFieldFactor` |
| Exact schema | n/a (no new tool argument) |
| Registration / availability | n/a |
| Handler | `src/farmbench/engine/beneficials.ts#beneficialSuppression` / `#cropRelevantBeneficialSuppression` / `#beneficialFieldFactor` |
| Engine mutation | none (pure function of persisted releases + clock) |
| Scheduler / Night caller | harvest settlement in `src/farmbench/engine/agronomy.ts` (whole-field and zoned), invoked from the agronomy system during the tick |
| Persisted state / invariants | reads `FieldState.beneficials`; invariant `invariants-extra.ts:537` |
| Observation / alert | `activeBeneficialReleaseView` exposes the same suppression value |
| Ledger / NAV settlement | suppression feeds `fieldPestQuality` → `cumulativeQuality` → yield → lot value; no direct cash entry |
| Evidence class | `source-verified` |

## Resolved claim (do not re-report)

The earlier dead-settlement-path claim is resolved in current source:
`fieldPestSuppression` reaches `fieldPestQuality` through
`cropRelevantBeneficialSuppression`, and `beneficialFieldFactor` remains an
advisory view read.

## Documentation drift exposed (Low)

`lat.md/precision-agronomy.md#Beneficial insects` still says
`beneficialFieldFactor` "scales pest damage in `fieldPestQuality`", while the
settlement path now uses `fieldPestSuppression`. This is a stale doc statement
and is recorded as L-04 in `findings-and-fixes.md`. It does not affect runtime
behaviour.

