# Findings and fixes — `lacewing` (re-run, source-verified)

Re-derived from current `src/`; no prior report establishes status. Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/doc/helper drift). Every finding is **source-verified**; no runtime probe.

## Current findings (still reproducing)

### BEN-02 [High] — Persisted input-lot purchase path unreachable from the public tool surface

**Evidence (source-verified).** `releaseBeneficials` accepts `options.lotId` (`beneficials.ts:105–111, 144–156`), but `field-work.ts#release_beneficials.invoke` calls it with no options (1348–1364) and the generated closed schema uses `input-schema-fallbacks.json#tools["release_beneficials"] = ["action","beneficialId","beneficial_id","fieldId","field_id"]` (no `lotId`). A directory-wide grep finds no `beneficial:*` product in `catalog/data/products/**`, so an agent cannot buy or select a lot; releases are cash-only and `INSUFFICIENT_INVENTORY` is unreachable.

**Exact fix.** In `field-work.ts#release_beneficials`, forward `stringArgAny(input,'lotId','lot_id')` as `options` and return `result.lotId`; add `lotId/lot_id` to the schema row; add a purchasable `beneficial:lacewing` product to the catalog — otherwise remove the lot path and its advertised rejection code.

**Regression — positive.** Order `beneficial:lacewing`, release with `lotId`, assert lot −1 and one ledger debit. **Negative:** forged `lotId` → `INSUFFICIENT_INVENTORY` with no ledger/inventory write.

### BEN-04 [Medium] — `scout_field` omits active releases

**Evidence (source-verified).** `field-work.ts#scout_field` result data (645–692) returns pressure/quality/resistance/advice but no `beneficialReleases`; the view is attached only by `observe-alerts.ts:2079` into `buildObservation`. Scouting `pestQuality` includes the factor (`field-work.ts:511`) but not the release list.

**Exact fix.** Add `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` to the `scout_field` result, or document `get_field_status`/`observe` as the mandatory release-status surface.

**Regression — positive.** After release, `scout_field` and `buildObservation` both report id, targets, daysRemaining, suppression. **Negative:** after expiry both omit it.

### BEN-07 [Medium] — Efficacy-band provenance computed but never exposed

**Evidence (source-verified + committed-artifact).** `beneficials.ts#beneficialProvenanceId` (221–229) has no callers (grep across `src/`). `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` rows exist (`catalog/provisional.ts`, `catalog/source-register.ts`, committed-artifact) but no tool links a release to them.

**Exact fix.** Include `beneficialProvenanceId(beneficialId)` in the `release_beneficials` result and in `activeBeneficialReleaseView`.

**Regression — positive.** Result and status both return `beneficial-lacewing-release-band`. **Negative:** caller-supplied `provenance` is echoed in `ignoredArgs` and cannot relabel the band.

### BEN-03 [Low] — `MIN_SUPPRESSION` floor private and absent from status

**Evidence (source-verified).** `beneficials.ts:66` module-private; read at 287/367 only; no status/tool publishes 0.4.

**Exact fix.** Export `MIN_SUPPRESSION` and include it in `activeBeneficialReleaseView`/status.

**Regression — positive.** Status reports `minSuppression:0.4` from the constant. **Negative:** caller-supplied `min_suppression` is ignored.

### BEN-09 [Low] — Tool description promises a release id the result never returns

**Evidence (source-verified).** `field-work.ts:1346–1347` says "Returns cost, release id and damage factor"; result data (1373–1385) returns `costCents` and `suppression` only.

**Exact fix.** Add `releaseId: result.releaseId` to the success data.

**Regression — positive.** Result includes a unique `releaseId` matching the persisted record. **Negative:** a forged `releaseId` in args is ignored; two calls produce distinct ids.

### BEN-01 [Low] — Price is per-acre; tool description omits the basis

**Evidence (source-verified).** `beneficials.ts:38,157–160` charges acres × 2,200; `observe.ts:300–307` honestly publishes `costCentsPerAcre:2200`. The misleading-price aspect is resolved by catalog disclosure; the prompt's flat "2,200¢" is shorthand, not a published contract.

**Exact fix.** Add "per acre" to the `release_beneficials` description in `field-work.ts`.

**Regression — positive.** Tool description and catalog agree. **Negative:** caller-supplied `acres`/`costCents` overrides are ignored.

### BEN-05 [Low] — `lat.md` names `beneficialFieldFactor` as the settlement helper

**Evidence (source-verified).** Settlement is `agronomy.ts#fieldPestSuppression` → `#cropRelevantBeneficialSuppression` → `beneficials.ts#beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1148`). `lat.md/precision-agronomy.md:55` names `beneficialFieldFactor` instead. The seam is live; this is doc drift only.

**Exact fix.** Correct the paragraph to name `cropRelevantBeneficialSuppression` as the settlement path and `beneficialFieldFactor` as the scouting projection.

**Regression — positive.** A release changes harvested quality while scouting reads the same factor. **Negative:** disabling the settlement helper removes the quality response.

### BEN-06 [Low] — Release record stores no target pest; expired rows pruned

**Evidence (source-verified).** `BeneficialRelease` stores id/beneficialId/dates (`state/field-state.ts:291–292`); targets derive from `isBeneficialId`; `beneficials.ts:189` writes `[...active, release]`.

**Exact fix.** Decide explicitly whether expiry history is retained; if so, cap retained rows and keep cap on active-only counts.

**Regression — positive.** Two releases yield unique ids and both active ones suppress. **Negative:** an expired row cannot consume the cap and leaves no stale suppression.

## Now-resolved / reclassified (verified against current source)

- **Stale "beneficialFieldFactor only a read-only scouting helper / dead live path" — resolved:** `cropRelevantBeneficialSuppression`/`beneficialSuppression` are live inputs to `fieldPestQuality` (`agronomy.ts:1148`); BEN-05 is now doc drift only. [source-verified]
- **Stale High "advertised fixed price is false" — reclassified to Low (BEN-01):** the agent-facing catalog publishes `costCentsPerAcre` (`observe.ts:304`). No commit changed the per-acre math; disclosure resolved the misleading aspect. [source-verified]
- **Active releases disclosed in observation:** `activeBeneficialReleaseView` is called by `observe-alerts.ts:2079`. [source-verified]
- **Remediation history:** `CHANGELOG.md` records the biological-control wave. [committed-artifact]
