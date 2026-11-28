# Findings and fixes — Lady beetle (`lady_beetle`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/friction), Low (localized schema/document/helper drift). Every finding below is **source-verified**; no runtime probe was run.

## 1. B-F1 [Medium] — Published 1,800c price is per acre, not a flat release cost

**B-F1 — [Medium] Published 1,800c price is per acre, not a flat release cost**

**Evidence (source-verified).** `beneficials.ts#BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre = 1800` and `releaseBeneficials` line 157-160 computes `costCents = Math.max(1, Math.round(field.acres * profile.costCentsPerAcre))`. A 40-acre release posts 72,000c, while the entity description says "1,800c". The engine result carries the authoritative `costCents`.

**Exact fix.** Expose/quote the per-acre basis in the release tool result and any economics readout, and reconcile the entity description to "1,800c per acre"; do not change the engine math.

**Regression — positive.** A 1-acre soybean field posts exactly 1,800c and returns costCents 1800.

**Regression — negative.** A 0-acre or unknown field returns UNKNOWN_FIELD / validation failure and posts no cash or inventory.

## 2. B-F2 [Low] — Public release tool cannot select a specific input lot

**B-F2 — [Low] Public release tool cannot select a specific input lot**

**Evidence (source-verified).** `releaseBeneficials` accepts `options.lotId` (beneficials.ts lines 105-111, 145-153), but the `field-work.ts#release_beneficials` handler (lines 1300-1316) never forwards it. It always auto-consumes the first matching `beneficial:lady_beetle` lot. Cash and inventory still settle, so this is friction, not a dead loop.

**Exact fix.** Forward `stringArgAny(input, "lotId", "lot_id")` into a fourth `options` argument of `releaseBeneficials` in the field-work handler.

**Regression — positive.** Specifying an explicit lotId consumes exactly that lot by one unit and returns lotId in the result.

**Regression — negative.** An absent or mismatched lotId returns INSUFFICIENT_INVENTORY with no ledger post.

## 3. B-F3 [Low] — MIN_SUPPRESSION is not exported

**B-F3 — [Low] MIN_SUPPRESSION is not exported**

**Evidence (source-verified).** `beneficials.ts:66` declares `const MIN_SUPPRESSION = 0.4;` while `MAX_BENEFICIAL_RELEASES_PER_FIELD` is exported. An external verifier must restate the literal.

**Exact fix.** Change to `export const MIN_SUPPRESSION = 0.4;` and import it in assertion helpers.

**Regression — positive.** An import from `beneficials.ts` returns 0.4.

**Regression — negative.** A package-level API check no longer reports a missing export.

## 4. B-F4 [Low] — lat.md names the scouting helper as the settlement helper

**B-F4 — [Low] lat.md names the scouting helper as the settlement helper**

**Evidence (source-verified).** `lat.md/precision-agronomy.md#Beneficial insects` (line 55) says `beneficialFieldFactor` scales pest damage in `fieldPestQuality`. Current settlement passes `fieldPestSuppression` → `cropRelevantBeneficialSuppression` at `agronomy.ts:1166`; `beneficialFieldFactor` feeds the tool-side scouting preview (`field-work.ts:463`) and `activeBeneficialReleaseView`. The old "read-only helper / dead live path" claim is resolved; only the named helper in the doc is imprecise.

**Exact fix.** Update the Beneficial insects paragraph to name `cropRelevantBeneficialSuppression` / `fieldPestSuppression` as the settlement path and describe `beneficialFieldFactor` as the scouting/result-view helper.

**Regression — positive.** A doc-to-code link check resolves harvest suppression through fieldPestSuppression.

**Regression — negative.** Removing cropRelevantBeneficialSuppression changes harvest quality; removing beneficialFieldFactor does not.

## Resolved / now-fixed (not counted as current findings)

- The stale claim that `beneficialFieldFactor` is only a read-only scouting helper and that the live suppression path is dead is **resolved**: `agronomy.ts#fieldPestSuppression` (line 441) calls `cropRelevantBeneficialSuppression` → `beneficialSuppression`, and the agronomy tick passes that factor into `fieldPestQuality` at line 1166, which drives harvest quality/settlement. [source-verified]
- Provider-facing schema for `release_beneficials` is **no longer an empty closed object**: `registry.ts` injects a generated closed schema and `input-schema-fallbacks.json` lists `beneficialId`/`beneficial_id`/`fieldId`/`field_id` for the tool. The stale B-F01 "schema hides every argument" claim is resolved. [source-verified]
- Active releases are disclosed to the agent: `activeBeneficialReleaseView` is called live from `observe-alerts.ts` (line 2079), exposing id, targets, days remaining and settlement suppression. [source-verified]
- CHANGELOG.md (committed artifact) records the biological-control remediation wave that wired suppression into settlement and refreshed provider schemas. [committed-artifact]
