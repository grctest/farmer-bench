# Stage 1 - Identity and profile

Scope: is `lacewing` a bounded, priced release with a published profile, and does scouting expose it from state?

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, opening `buildStartingState` (F-001, 40 acres, 10,000,000¢ cash), soybean stand day 130, release day 140, horizon 365. Not run.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `BENEFICIAL_PROFILES.lacewing` = Green lacewings, targets `soybean_aphid` + `corn_rootworm`, efficacy 0.3, 2,200¢/acre, 35 days | source-verified | Pass |
| Exactly one registry entry | one `release_beneficials` entry in `fieldWorkToolEntries`; `TOOL_BY_NAME` rejects duplicates at construction; no alias | source-verified | Pass |
| Reachable | no `available` predicate and no `prerequisite` on the entry; phase `M/A/E` | source-verified | Pass (requires a planted compatible stand in the handler) |
| Executed | `releaseBeneficials` prices and records the release | source-verified | Pass |
| Effective | profile drives suppression through `beneficialSuppression` | source-verified | Pass (see stage 3) |
| Observable | `catalogues.beneficials` and per-field `beneficialReleases` | source-verified | Pass |
| Settled | provisional band registered in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` | source-verified | Pass |
| Provenance visible | `beneficialProvenanceId` returned by the release tool only; confidence/tolerance are not published anywhere agent-reachable | source-verified | Low gap (BEN-W14) |

## Trace

| Field | Reading |
|---|---|
| Tool / schema | `release_beneficials` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, order 24.6); `scout_field` (`order 17.5`) |
| Registration / availability | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`); `providerVisibleTools` admits it (not a placeholder, `agentSafe !== false`); `availableToolsForState` has no state predicate for it; `isToolAvailableInPhase` admits morning/afternoon/evening |
| Handler | `release_beneficials.invoke` reads `fieldId`/`field_id`, `beneficialId`/`beneficial_id`, optional `lotId`/`lot_id` |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials` |
| Scheduler / Night caller | none for identity; `createAgronomySystem` consumes the profile in settlement (stage 3) |
| Persisted state / invariants | `FieldState.beneficials?: readonly BeneficialRelease[]` (`src/farmbench/engine/state/field-state.ts`); `assertCropAnimalCareState` caps active records, checks unique ids, valid ids and `untilDay <= 365` |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` -> `catalogues.beneficials` (id, name, targetPestIds, efficacy, costCentsPerAcre, persistenceDays, maxActivePerField, enablingTool); `activeBeneficialReleaseView` in the field projection and `scout_field` |
| Ledger / NAV settlement | none in this stage; see stage 2 |
| Exact source symbols | `BENEFICIAL_PROFILES`, `MAX_BENEFICIAL_RELEASES_PER_FIELD`, `MIN_SUPPRESSION`, `beneficialProvenanceId`, `beneficialInputProductId`, `activeBeneficialReleaseView` |
| Evidence class | source-verified; no runtime probe |

## Checks performed

1. `BENEFICIAL_PROFILES.lacewing` matches the prompt's identity exactly: name `Green lacewings`, `targetPestIds: ['soybean_aphid', 'corn_rootworm']`, `efficacy: 0.3`, `costCentsPerAcre: 2200`, `persistenceDays: 35`.
2. Both target ids exist in `PEST_PROFILES` and are `kind: 'insect'`: `soybean_aphid` (`cropIds: ['soybean']`, `maxYieldLossPct: 0.2`, susceptible `vegetative`/`flowering`) and `corn_rootworm` (`cropIds: ['corn', 'corn_early']`, `maxYieldLossPct: 0.25`, susceptible `emergence`/`vegetative`). A release is therefore crop-relevant on soybean (aphid) and corn (rootworm) and refused on e.g. winter wheat (`beneficialTargetsCrop` false).
3. `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` and `MIN_SUPPRESSION = 0.4` are exported constants; the cap is published in the observation as `maxActivePerField`.
4. The observation catalogue is built from `BENEFICIAL_PROFILES` itself (`Object.values`), so the scout/observation view cannot drift from the profile table on the fields it publishes.
5. The catalog product row `beneficial:lacewing` exists in `src/farmbench/catalog/data/products/bee_supply.json` with `base_price.amount_cents: 2200` and `unit: 'each'`, so the input-lot path is orderable (`order_input` accepts any catalog product).
6. Provenance: `beneficialProvenanceId('lacewing')` = `beneficial-lacewing-release-band`, present in both `PROVISIONAL_REGISTER` (efficacy 0.30, 2,200¢/acre, 35 days, tolerance 25%) and `SOURCE_REGISTER` (internal provisional band, confidence low, no field efficacy trial).

## Findings

- **BEN-W14 (Low)** - provenance is only an opaque id returned by a paid mutation; confidence/tolerance are unpublished. See `findings-and-fixes.md`.
- **BEN-W15 (Low)** - `MIN_SUPPRESSION` is math-correct but unreachable with the published efficacy bands. See `findings-and-fixes.md`.
- **BEN-W16 (Low)** - `cropRelevantPestIds` admits provisional profiles that settlement excludes; not reachable for lacewing today. See `findings-and-fixes.md`.

## Verdict

Identity and profile: **Pass** with three Low gaps. The profile is bounded and priced, both targets are published insect guilds, the cap and floor exist, and scouting/observation expose the profile from the same table the engine uses. Nothing here was runtime-probed.
