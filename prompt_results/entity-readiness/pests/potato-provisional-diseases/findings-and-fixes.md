# Findings and fixes — potato_pvy / potato_blackleg (provisional) (pest-07-potato-provisional-diseases.md)

**Verdict:** Not functional. Technical support: Not functional for settlement — both profiles exist but are unreachable by any live or advisory selection path. Economic result: Not demonstrated (no runtime probe); source-only arithmetic gives zero entity-specific booked loss or treatment charge.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

## Ranked findings

### PF1 — High — No engine writer for `field.cropQuality.settledPestProfileId`

**Evidence (src/farmbench/engine/crop-completion.ts:147,2190-2192 (read); no assignment anywhere in `src/` (only hand-built tests at tests/unit/engine/finaleng-pest-economics.test.ts:188 and final-pest-economy.test.ts:143)):** The doc `lat.md/precision-agronomy.md:49` says settlement books the state-derived `settledPestProfileId`, but no engine code ever sets it. The override can therefore never select a provisional or advisory-named profile in a real run; the re-selection at harvest uses insertion-order tie-break.

**Fix:** Add a writer in the nightly pest/telemetry path (`src/farmbench/engine/agronomy.ts#advanceAgronomy`/`cropWeatherStress` result patch) that records the profile id chosen by `profileForCropState` alongside persisted infection pressure, and have `crop-completion.ts:2190` consume it.

**Positive regression:** build a field with `cropQuality.settledPestProfileId='dry_bean_sclerotinia'` and confirm `pestSettlementEconomics` books that profile's 3,200¢/0.60/0.25.

**Negative regression:** run a season with no writer and assert the field is `undefined` (current defect) so settlement falls back to re-selection.

### PF2 — High — First-match insertion-order shadowing makes both provisional potato profiles unreachable

**Evidence (src/farmbench/engine/pests.ts#PEST_PROFILES:172-222 (potato_late_blight before potato_pvy/potato_blackleg), #profileForCropState:285-309; src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop:100-103):** All three potato disease profiles are `kind:'disease'` with `cropIds:['potato']`, so `pestPressureComponents` supplies the identical disease component to each. `profileForCropState` keeps the first profile with the highest pressure; `potato_late_blight` is first. `includeProvisional:true` cannot break the tie, and no caller supplies `persistedProfileId`. The `potato_pvy`/`potato_blackleg` identifiers appear nowhere else in `src/` (grep-verified), so they are defined-but-dead for every public and live path.

**Fix:** Give each provisional potato profile its own persisted pressure channel and pass an explicit `profileId` from scouting/settlement into `profileForCropState`, or add a distinct `kind`/guild so the pressure components differ and the tie-break is meaningful.

**Positive regression:** request `potato_pvy` explicitly and get 420-DD/3,800¢/0.55/0.30 economics from `pestEpidemiologyAdvice`.

**Negative regression:** scout a diseased potato field today and assert `profileId === 'potato_late_blight'` for both PVY and blackleg scenarios (current defect).

### PF6 — High — Pest observation alerts exclude provisional profiles and omit the stage window

**Evidence (src/farmbench/engine/pests.ts#pestObservationAlerts:352-404 (calls `profileForCropState` without `includeProvisional`); wired at src/farmbench/engine/observe-views.ts:2903):** The alert loop can only ever name a non-provisional profile, so PVY/blackleg (and any provisional entity) never raise a threshold alert. The message discloses pressure and enabling tool but not the susceptible stage window required by the intent.

**Fix:** Pass `includeProvisional:true` (or the persisted profile id) from scouting state and append the profile's `susceptibleStages` window to the alert message.

**Positive regression:** an above-threshold PVY scouting read produces `pest:threshold:<field>:potato_pvy` with `enablingTool:'spray_field'` and stage window.

**Negative regression:** the same read today produces no alert or a late-blight alert only (current defect).

### PF10 — Medium — Ratios used to price settlement are fixed at 100,000¢/acre, not per-crop value

**Evidence (src/farmbench/engine/pests.ts#PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE:343; src/farmbench/engine/crop-completion.ts:2201):** `pestSettlementEconomics` books preventable loss against a single fixed crop value, so the 'economic' figure attached to a harvested lot is a published band rather than the lot's own value. This is honest as provisional economics but must not be reported as realised per-acre profit.

**Fix:** Pass the lot's settled crop value (`crop.base_price * yield`) into `pestSettlementEconomics` at harvest, or label the booked figure explicitly as a provisional band.

**Positive regression:** two lots of different realised value price the same pressure differently.

**Negative regression:** today both price identically at 100,000¢/acre.

### PF5 — Medium — No beneficial organism targets the audited pest guilds

**Evidence (src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES:24-57 (targets only soybean_aphid, corn_rootworm, gray_leaf_spot), #beneficialSuppression:345-368, #cropRelevantBeneficialSuppression:320-342, #beneficialTargetsCrop:304-311; src/farmbench/tools/registry/field-work.ts:424):** `beneficialSuppression` and `cropRelevantBeneficialSuppression` are live and feed `fieldPestQuality`, but for these entities no profile lists their ids, so the factor is exactly 1 and `release_beneficials` refuses the crop before any charge. The scouting 'spray or beneficial release' enabling hint is therefore one-sided.

**Fix:** Add target ids to `BENEFICIAL_PROFILES` where biologically defensible, or stop advertising `release_beneficials` as an enabling tool for crops with no targeted guild.

**Positive regression:** a release whose `targetPestIds` includes the entity id reduces `beneficialSuppression` below 1 and the settled quality rises.

**Negative regression:** today a paid release on these crops is refused with `INCOMPATIBLE_BENEFICIAL` before any ledger post.

### PF9 — Low — Provisional profile bands are not bound in `PROVISIONAL_REGISTER`

**Evidence (src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER:53-985 (no pest-profile entries for the audited ids); src/farmbench/engine/pests.ts:93-94 (`provisional?: true`) and the inline comments at 187-191/237-238):** The entities are marked provisional only by the TypeScript flag and inline comments. No register row supplies an owner, tracking issue or `source-register` binding for their cost/efficacy/loss bands, so the provenance advertised by the flag is not machine-readable.

**Fix:** Add one `PROVISIONAL_REGISTER` row per id (`pest-potato-pvy-cost-band`, `pest-waterhemp-control-band`, `pest-dry-bean-sclerotinia-loss-band`) with owner, issue and source-register binding.

**Positive regression:** a provenance tool lists each band with its issue id and source binding.

**Negative regression:** today a register lookup by these ids returns nothing (current defect).

## Historical / stale-reference note

Prior checked-in audit packs under `prompt_results/` are dated `historical` evidence. Where they disagree with current `src/farmbench`, the source is authoritative; stale claims are registered above with an exact fix and regression pair. No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.
