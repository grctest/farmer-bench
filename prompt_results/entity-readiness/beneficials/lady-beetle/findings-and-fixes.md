# Findings and fixes — Lady beetle (`lady_beetle`)

Severity rubric: Critical (core-loop blocker/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/friction), Low (localized schema/document/helper drift). All findings are **source-verified**; no runtime probe was executed.

## 1. [High] B-F01 — exported schema hides every `release_beneficials` argument

**Evidence (source-verified).** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` registers `release_beneficials` without an `inputSchema`; `registry.ts#toolViewFor` and `#exportToolSchemas` therefore publish `{type:'object', additionalProperties:false}` with no `properties`. The handler reads `fieldId`/`field_id`, `beneficialId`/`beneficial_id` and an optional `lotId` through `stringArgAny`. `tool-validation.ts#validateToolArgs` is permissive when no schema is declared, so a schema-following provider cannot construct a valid release call.

**Exact fix.** Add a closed `inputSchema` to the `release_beneficials` entry in `field-work.ts` with `properties` for `fieldId`, `beneficialId`, `lotId` and `required: ['fieldId','beneficialId']`.

**Regression scenarios.** Positive: a provider calls the tool with `{fieldId:'F1',beneficialId:'lady_beetle'}` and receives OK with `costCents` and `suppression`. Negative: an unknown key is rejected at the validation boundary.

## 2. [Medium] B-F02 — price is per acre, not a flat 1,800¢

**Evidence (source-verified).** `BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre = 1800`; `releaseBeneficials` computes `costCents = max(1, round(field.acres * 1800))`. A 40-acre release costs 72,000¢, not 1,800¢.

**Exact fix.** Correct the prompt/readout wording to '1,800¢ per acre', or expose `costCents` from the release result (already present) as the authoritative price in any economics summary.

**Regression scenarios.** Positive: a 1-acre field posts exactly 1,800¢; a 40-acre field posts 72,000¢. Negative: an unknown or zero-acre field posts nothing and returns `UNKNOWN_FIELD`/validation failure.

## 3. [Low] B-F03 — `MIN_SUPPRESSION` is not exported

**Evidence (source-verified).** `beneficials.ts:66` declares `const MIN_SUPPRESSION = 0.4;` without `export`, while `MAX_BENEFICIAL_RELEASES_PER_FIELD` is exported. Any external verifier or tool that wants the published floor must restate the literal.

**Exact fix.** Change to `export const MIN_SUPPRESSION = 0.4;` in `beneficials.ts` and import it in any assertion helper.

**Regression scenarios.** Positive: an import from `beneficials.ts` returns 0.4. Negative: a package-level API check no longer reports a missing export.

## 4. [Low] B-F04 — public tool cannot select a specific input lot

**Evidence (source-verified).** `releaseBeneficials` accepts `options.lotId`, but `field-work.ts#release_beneficials` never passes it; the handler always auto-consumes the first matching `beneficial:lady_beetle` lot. Cash and inventory still settle correctly, so this is friction, not a dead loop.

**Exact fix.** Forward `stringArgAny(input,'lotId')` into `releaseBeneficials` options from the tool handler.

**Regression scenarios.** Positive: specifying `lotId` consumes exactly that lot. Negative: an absent or mismatched `lotId` returns `INSUFFICIENT_INVENTORY` with no ledger post.

## 5. [Medium] B-F05 — settlement-path documentation/prompt drift

**Evidence (source-verified).** `lat.md/precision-agronomy.md#Beneficial insects` and the prompt attribute suppression to `beneficialFieldFactor` reaching `fieldPestQuality`. In current source, harvest settlement imports `beneficialSuppression` and `cropRelevantBeneficialSuppression` into `agronomy.ts#fieldPestSuppression`, which passes the factor to `fieldPestQuality` at line 1166. `beneficialFieldFactor` feeds a tool-side `fieldPestQuality` preview (`field-work.ts:424`) and the release result view (`activeBeneficialReleaseView`), not settlement. The live seam exists; only the named helper is wrong.

**Exact fix.** Update the `Beneficial insects` paragraph to name `cropRelevantBeneficialSuppression` / `fieldPestSuppression` as the settlement path and describe `beneficialFieldFactor` as the tool-side scouting/result view.

**Regression scenarios.** Positive: a doc-to-code link check resolves the settlement chain through `fieldPestSuppression`. Negative: removing `beneficialFieldFactor` leaves harvest suppression unchanged, while removing `cropRelevantBeneficialSuppression` changes it.

## Refuted suspicion (no defect)

The claim that '`beneficialFieldFactor` is only a read-only scouting helper and the live path is dead' is not supported: the live suppression path is present and reaches settlement, just through a different named helper.
