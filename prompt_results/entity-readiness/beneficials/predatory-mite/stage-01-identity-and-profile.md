# Stage 1 — Identity and profile (`predatory_mite` re-run)

**Stage verdict:** Partially functional — profile and cap source-verified; profile from state not exposed by `scout_field`.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | One registration for `release_beneficials` (`field-work.ts:1340-1391`); `get_certifications`-style profile read via `buildObservation.catalogues.beneficials` (`observe.ts:299-308`). No shadow registration. | source-verified |
| Reachable | Phase M/A/E; `registry.ts:339-342` requires fieldId + beneficialId. No hidden state needed for the cash path. | source-verified |
| Executed | Handler validates `isBeneficialId` (`field-work.ts:1356-1358`) then calls the engine. | source-verified |
| Effective | `BENEFICIAL_PROFILES.predatory_mite` publishes 0.25, 2000¢/acre, 28 days, target `gray_leaf_spot` (beneficials.ts:49-56). | source-verified |
| Observable | Catalogue publishes efficacy, costCentsPerAcre, persistenceDays, targetPestIds and enablingTool (`observe.ts:299-308`); no provenance id (BEN-07), no floor (BEN-03). | source-verified |
| Settled | n/a at identity stage; cap/floor constants are validated by `invariants-extra.ts:402-429`. | source-verified |
| Repeatable | Cap 6 (`beneficials.ts:63`) counts active releases only (`isActiveBeneficialRelease:78-87`). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Profile loads with stated terms | `beneficials.ts#predatory_mite:41-56` | source-verified | Reproduces |
| Target guild + crops | `pests.ts:127-139; pests.ts:99-139` | source-verified | Reproduces |
| Cap and floor constants | `beneficials.ts:63,66` | source-verified | Reproduces |
| Profile exposed via scouting | `field-work.ts:648-693; observe.ts:299-308` | source-verified | Partial — catalogue yes, scout_field no (BEN-04) |
| Provenance register rows | `provisional.ts:874; source-register.ts:1420` | committed-artifact | Rows exist; no caller (BEN-07) |

## Analysis

The profile is authority for handler, suppression math and provenance (`beneficials.ts:18-22`). The predatory_mite catalog row and register rows are dated evidence only. `scout_field` computes a suppression-aware quality read but exposes no profile or release list; static profiles are exposed only through `buildObservation`. beneficial-predatory-mite-release-band

## Findings carried by this stage

BEN-03, BEN-04, BEN-05, BEN-07
