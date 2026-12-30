# Stage 1 — Identity and profile

**Verdict: Fully functional (source-verified; runtime not re-probed).**

## Audited entity and scenario

`parasitic_wasp` on a planted corn field of `A` acres; seed
`parasitic-wasp-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon
365 days.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Profile exists with the published band | `BENEFICIAL_PROFILES.parasitic_wasp` in `src/farmbench/engine/beneficials.ts:38` ("Parasitic wasps", `targetPestIds:['corn_rootworm']`, `efficacy:0.4`, `costCentsPerAcre:2600`, `persistenceDays:25`) | `source-verified` |
| Six-active-release cap | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` — `src/farmbench/engine/beneficials.ts:60` | `source-verified` |
| Suppression floor | `MIN_SUPPRESSION = 0.4` exported — `src/farmbench/engine/beneficials.ts:63` | `source-verified` |
| Target pest exists and covers corn | `PEST_PROFILES.corn_rootworm` — `src/farmbench/engine/pests.ts:340` (`cropIds:['corn','corn_early']`, `kind:'insect'`, `maxYieldLossPct:0.25`, `susceptibleStages:['emergence','vegetative']`) | `source-verified` |
| Crop/pest compatibility gate | `beneficialTargetsCrop` (`beneficials.ts:448`) uses `cropRelevantPestIds` (`beneficials.ts:435`), which reads `PEST_PROFILES` | `source-verified` |
| Profile is exposed in the tool catalogue from state | `buildObservation` catalogue `catalogues.beneficials` — `src/farmbench/engine/observe.ts:490` maps every `BENEFICIAL_PROFILES` entry with `targetPestIds`, `targetKind`, `efficacy`, `costCentsPerAcre`, `persistenceDays`, `provenanceId`, `provisional:true`, `enablingTool:'release_beneficials'` | `source-verified` |
| Provenance row is registered | `beneficialProvenanceId('parasitic_wasp')` = `beneficial-parasitic-wasp-release-band`; rows in `src/farmbench/catalog/provisional.ts:919` and `src/farmbench/catalog/source-register.ts:1492` | `source-verified` |
| Priced input product row exists | `src/farmbench/catalog/data/products/bee_supply.json:96` (`beneficial:parasitic_wasp`, name "Parasitic wasps (release)", `base_price: {amount_cents: 2600, unit: 'each'}`, confidence `low`) | `committed-artifact` |
| Scouting exposes the profile from state | `scout_field` returns per-field `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` — `src/farmbench/tools/registry/field-work.ts:1033`; the field observation also carries `beneficialReleases`, `beneficialCap`, `beneficialEligibility`, `strongestBeneficialRelease` via `fieldDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:3856`, wired at `observe.ts:6153`) | `source-verified` |

## Registration and identity checks

- Exactly one registration: `release_beneficials` is one `field_work` entry at
  `src/farmbench/tools/registry/field-work.ts:1876` (order 24.6, phase `M/A/E`).
- No placeholder, no `agentSafe: false`, no alias/duplicate registration;
  `TOOL_REGISTRY` construction keys `TOOL_BY_NAME` and throws on duplicates
  (`src/farmbench/tools/registry.ts`).
- Provider schema admits `fieldId`/`field_id` and
  `beneficialId`/`beneficial_id` as required alternatives
  (`REQUIRED_TOOL_ARGS.release_beneficials`, `registry.ts:578`), and
  `lotId`/`lot_id` via `COMMON_TOOL_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:1408-1409`).

## Gaps recorded at this stage

- `beneficialFieldEligibility` (`beneficials.ts:324`) checks crop guild, cap and
  same-day duplicate but **not the crop stage**; a corn field outside
  `corn_rootworm`'s susceptible stages (`emergence`, `vegetative`) is still
  eligible and charged (finding PW-02).
- The `cropRelevantPestIds` check is crop-wide, so profile exposure is correct
  but does not tell the agent whether today's stage is effective.

## Outcome

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass (requires planted crop + cash; no domain prerequisite) |
| Executed | pass in source (handler, ledger, record) |
| Effective | pass with stage caveat (PW-02) |
| Observable | pass |
| Settled and durable | pass |
| Repeatable and economical | partial (PW-03) |
