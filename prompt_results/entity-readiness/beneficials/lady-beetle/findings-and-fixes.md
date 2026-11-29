# Findings and fixes — Lady beetle (`lady_beetle`)

Re-derived from current `src/`. All findings **source-verified**; no runtime probe.

## Current findings (still reproducing)

### B-F1 [Medium] — Published 1,800¢ price is per acre, not a flat release cost

**Evidence (source-verified).** `beneficials.ts#BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre = 1800` (29) and `releaseBeneficials` (157–160) computes `costCents = Math.max(1, Math.round(field.acres × 1800))`. A 40-acre release posts 72,000¢, while the entity description says "1,800¢". The catalog (`observe.ts:300–307`) discloses `costCentsPerAcre` and the result carries authoritative `costCents`, so an agent can price it correctly.

**Exact fix.** Expose/quote the per-acre basis in the `release_beneficials` tool result and economics readout, and reconcile the entity description to "1,800¢ per acre"; do not change the engine math.

**Regression — positive.** A 1-acre soybean field posts exactly 1,800¢ and returns `costCents:1800`. **Negative:** a 0-acre/unknown field returns UNKNOWN_FIELD/validation failure and posts no cash or inventory.

### B-F2 [Low] — Public release tool cannot select a specific input lot

**Evidence (source-verified).** `releaseBeneficials` accepts `options.lotId` (`beneficials.ts:105–111, 145–153`), but the `field-work.ts#release_beneficials` handler (1348–1364) calls it with only `(state, fieldId, beneficialId, state.clock)` — no options. It auto-consumes the first matching lot. Cash/inventory still settle.

**Exact fix.** Forward `stringArgAny(input,'lotId','lot_id')` as a fourth `options` argument and return `result.lotId`.

**Regression — positive.** An explicit lotId consumes exactly that lot by one unit and returns `lotId`. **Negative:** absent/mismatched lotId returns `INSUFFICIENT_INVENTORY` with no ledger post.

### B-F3 [Low] — `MIN_SUPPRESSION` floor not exported

**Evidence (source-verified).** `beneficials.ts:66` declares `const MIN_SUPPRESSION = 0.4` (module-private), read at 287/367; `MAX_BENEFICIAL_RELEASES_PER_FIELD` is exported. An external verifier must restate the literal.

**Exact fix.** Change to `export const MIN_SUPPRESSION = 0.4;` and import in assertion helpers.

**Regression — positive.** An import from `beneficials.ts` returns 0.4. **Negative:** a package API check no longer reports a missing export.

### B-F4 [Low] — `lat.md` names the scouting helper as the settlement helper

**Evidence (source-verified).** `lat.md/precision-agronomy.md:55` says `beneficialFieldFactor` scales pest damage in `fieldPestQuality`. Current settlement passes `fieldPestSuppression` → `cropRelevantBeneficialSuppression` at `agronomy.ts:1148`; `beneficialFieldFactor` feeds the tool-side scouting preview (`field-work.ts:511`) and `activeBeneficialReleaseView` (260). Both are live; only the named helper in the doc is imprecise.

**Exact fix.** Update the paragraph to name `cropRelevantBeneficialSuppression`/`fieldPestSuppression` as the settlement path and describe `beneficialFieldFactor` as the scouting/result-view helper.

**Regression — positive.** A doc-to-code link check resolves harvest suppression through `fieldPestSuppression`. **Negative:** removing the settlement helper changes harvest quality; removing the scouting helper does not.

## Resolved / now-fixed (verified; not counted)

- **Stale "beneficialFieldFactor only read-only / dead live path" claim resolved.** `agronomy.ts#fieldPestSuppression` (440–452) calls `cropRelevantBeneficialSuppression` → `beneficialSuppression`, and the tick passes it into `fieldPestQuality` at 1148; `beneficialFieldFactor` is also live in scouting. [source-verified]
- **"Schema hides every argument" resolved.** `registry.ts` injects a generated closed schema and `input-schema-fallbacks.json` lists `beneficialId`/`beneficial_id`/`fieldId`/`field_id` for `release_beneficials`. [source-verified]
- **Active releases disclosed.** `activeBeneficialReleaseView` is called live by `observe-alerts.ts:2079`, exposing id, targets, days remaining and settlement suppression. [source-verified]
- **Remediation history.** `CHANGELOG.md` records the biological-control remediation wave. [committed-artifact]
