# Findings and fixes — waterhemp (pest-08-waterhemp.md)

**Verdict:** Partially functional. Technical support: Partial — generic weed pressure, seedbank and resistance machinery are live, but none of them is waterhemp-specific; the profile's 1,800¢ cost / 0.85 efficacy / 0.30 max loss are not charged or settled. Economic result: Not demonstrated (no runtime probe); source shows weed-pass charges of 800/1,400/2,800¢/acre from `WEED_TOOL_ECONOMICS`, not the advertised 1,800¢/acre.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

## Ranked findings

### PF1 — High — No engine writer for `field.cropQuality.settledPestProfileId`

**Evidence (src/farmbench/engine/crop-completion.ts:147,2190-2192 (read); no assignment anywhere in `src/` (only hand-built tests at tests/unit/engine/finaleng-pest-economics.test.ts:188 and final-pest-economy.test.ts:143)):** The doc `lat.md/precision-agronomy.md:49` says settlement books the state-derived `settledPestProfileId`, but no engine code ever sets it. The override can therefore never select a provisional or advisory-named profile in a real run; the re-selection at harvest uses insertion-order tie-break.

**Fix:** Add a writer in the nightly pest/telemetry path (`src/farmbench/engine/agronomy.ts#advanceAgronomy`/`cropWeatherStress` result patch) that records the profile id chosen by `profileForCropState` alongside persisted infection pressure, and have `crop-completion.ts:2190` consume it.

**Positive regression:** build a field with `cropQuality.settledPestProfileId='dry_bean_sclerotinia'` and confirm `pestSettlementEconomics` books that profile's 3,200¢/0.60/0.25.

**Negative regression:** run a season with no writer and assert the field is `undefined` (current defect) so settlement falls back to re-selection.

### PF7 — High — Waterhemp's published economics are advisory-only; live weed control uses a different ladder

**Evidence (src/farmbench/engine/pests.ts#PEST_PROFILES.waterhemp:223-236 (1,800¢/0.85/0.30); src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438 (800/1,400/2,800¢), #BLOCKING_WEED_SPECIES:1463-1469, #weedSeedBankEntryAfterControl:1496 (no production caller); src/farmbench/engine/soil.ts#advanceWeedSeedbank:1134 (species-agnostic)):** A spray/herbicide or mechanical weed pass charges the ladder price, never 1,800¢/acre, and `advancePestPressure`'s efficacy is a caller-supplied constant 0 in `pestPressureComponents`. The waterhemp-aware seed-return helper is test-only, so the species has no distinctive live effect on seedbank or yield.

**Fix:** Thread the species id from field scouting into `advanceWeedSeedbank`/`weedSeedBankEntryAfterControl` and charge the profile cost through the weed tool handler when the chosen guild is waterhemp.

**Positive regression:** a waterhemp pass on corn charges 1,800¢/acre and uses 0.85 efficacy in the persisted seedbank return.

**Negative regression:** today a herbicide pass charges 2,800¢ and `weedSeedbank` growth is identical for waterhemp and any cosmetic weed (current defect).

### PF10 — Medium — Ratios used to price settlement are fixed at 100,000¢/acre, not per-crop value

**Evidence (src/farmbench/engine/pests.ts#PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE:343; src/farmbench/engine/crop-completion.ts:2201):** `pestSettlementEconomics` books preventable loss against a single fixed crop value, so the 'economic' figure attached to a harvested lot is a published band rather than the lot's own value. This is honest as provisional economics but must not be reported as realised per-acre profit.

**Fix:** Pass the lot's settled crop value (`crop.base_price * yield`) into `pestSettlementEconomics` at harvest, or label the booked figure explicitly as a provisional band.

**Positive regression:** two lots of different realised value price the same pressure differently.

**Negative regression:** today both price identically at 100,000¢/acre.

### PF3 — Medium — `pestDegreeDayPressure` and `pestDailyGrowth` have no callers anywhere

**Evidence (src/farmbench/engine/pests.ts#pestDegreeDayPressure:543, #pestDailyGrowth:682; zero references outside their definitions (grep over `src/` and `tests/`)):** The design doc `lat.md/precision-agronomy.md:45-47` correctly calls these advisory, but they are exported with no tool, no live caller and no test caller. `pestLossBand` is likewise not directly called outside `pests.ts` (it is reached transitively through `pestSettlementEconomics` and `pestTreatmentDecision`).

**Fix:** Either expose them through `field-work-advisory.ts#pestEpidemiologyAdvice` with an explicit advisory label, or delete the dead exports and update the doc so the advisory surface is honest.

**Positive regression:** an advisory tool returns a degree-day pressure and daily-growth band labelled `advisoryOnly:true`.

**Negative regression:** assert no production module imports either symbol (current state) and that no settlement path prices them.

### PF5 — Medium — No beneficial organism targets the audited pest guilds

**Evidence (src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES:24-57 (targets only soybean_aphid, corn_rootworm, gray_leaf_spot), #beneficialSuppression:345-368, #cropRelevantBeneficialSuppression:320-342, #beneficialTargetsCrop:304-311; src/farmbench/tools/registry/field-work.ts:424):** `beneficialSuppression` and `cropRelevantBeneficialSuppression` are live and feed `fieldPestQuality`, but for these entities no profile lists their ids, so the factor is exactly 1 and `release_beneficials` refuses the crop before any charge. The scouting 'spray or beneficial release' enabling hint is therefore one-sided.

**Fix:** Add target ids to `BENEFICIAL_PROFILES` where biologically defensible, or stop advertising `release_beneficials` as an enabling tool for crops with no targeted guild.

**Positive regression:** a release whose `targetPestIds` includes the entity id reduces `beneficialSuppression` below 1 and the settled quality rises.

**Negative regression:** today a paid release on these crops is refused with `INCOMPATIBLE_BENEFICIAL` before any ledger post.

### PF4 — Low — Advisory-only claim is stale for `projectResistanceTrajectory` and `pestLossBand`

**Evidence (src/farmbench/engine/agronomy.ts#fieldMoaResistance:333-337 (live via observe-alerts.ts:1515 and invariants.ts:500); src/farmbench/engine/pests.ts#pestSettlementEconomics:428 -> src/farmbench/engine/crop-completion.ts:2198):** The prompt's 'these helpers have no production callers' statement is no longer true for two of them: `projectResistanceTrajectory` seeds season-opening resistance in a production function, and `pestLossBand` prices real harvest settlement through `pestSettlementEconomics`. `lat.md/precision-agronomy.md:47` already reflects the former; the audit prompt text does not.

**Fix:** Update the stale prompt/reference text (not source) to name the live call paths, keeping `pestDegreeDayPressure`, `pestDailyGrowth` and `projectResistanceTrajectory`'s projection semantics correctly classified.

**Positive regression:** assert `fieldMoaResistance` returns a prior-year factor derived from `projectResistanceTrajectory`.

**Negative regression:** assert `pestDegreeDayPressure` still has zero callers.

### PF9 — Low — Provisional profile bands are not bound in `PROVISIONAL_REGISTER`

**Evidence (src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER:53-985 (no pest-profile entries for the audited ids); src/farmbench/engine/pests.ts:93-94 (`provisional?: true`) and the inline comments at 187-191/237-238):** The entities are marked provisional only by the TypeScript flag and inline comments. No register row supplies an owner, tracking issue or `source-register` binding for their cost/efficacy/loss bands, so the provenance advertised by the flag is not machine-readable.

**Fix:** Add one `PROVISIONAL_REGISTER` row per id (`pest-potato-pvy-cost-band`, `pest-waterhemp-control-band`, `pest-dry-bean-sclerotinia-loss-band`) with owner, issue and source-register binding.

**Positive regression:** a provenance tool lists each band with its issue id and source binding.

**Negative regression:** today a register lookup by these ids returns nothing (current defect).

## Historical / stale-reference note

Prior checked-in audit packs under `prompt_results/` are dated `historical` evidence. Where they disagree with current `src/farmbench`, the source is authoritative; stale claims are registered above with an exact fix and regression pair. No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.
