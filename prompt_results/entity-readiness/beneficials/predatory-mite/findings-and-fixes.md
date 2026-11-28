# Findings and fixes — `predatory_mite` (re-run, source-verified)

Severity definitions as in the prompt. All findings re-derived from current `src/`.

| ID | Severity | Finding |
|---|---|---|
| BEN-02 | High | Persisted input-lot purchase path unreachable from the public tool |
| BEN-04 | Medium | `scout_field` omits active releases; only `buildObservation` discloses them |
| BEN-07 | Medium | Efficacy-band provenance computed but never exposed for a release |
| BEN-03 | Low | `MIN_SUPPRESSION` floor private and absent from status views |
| BEN-09 | Low | Tool description promises a release id the result never returns |
| BEN-01 | Low (downgraded) | Price is per-acre, not flat 2,000¢; catalogue discloses the basis |
| BEN-05 | Low | `lat.md` names `beneficialFieldFactor` as the settlement helper |
| BEN-06 | Low | No stored target pest; expired rows pruned |
| BEN-08 | Informational | `MIN_SUPPRESSION` floor never binds at efficacy 0.25 (correct `Math.max` semantics) |

### BEN-02 — Lot path unreachable (High)
- **Evidence:** `beneficials.ts:105-111,144-156` supports `lotId`; `field-work.ts:1311-1316` passes none; `registry.ts:339-342` admits no lot arg; no `beneficial:*` product in `catalog/data/products/*.json`. **Class:** source-verified.
- **Fix:** add `lotId/lot_id` to handler + `registry.ts` groups, add `beneficial:predatory_mite` product row, return `lotId`.
- **Positive:** order lot then release with `lotId`; assert lot −1 and one debit. **Negative:** forged `lotId` → `INSUFFICIENT_INVENTORY`, no writes.

### BEN-04 — `scout_field` omits releases (Medium)
- **Evidence:** `field-work.ts:595-646`; view only via `observe-alerts.ts:2079`. **Class:** source-verified.
- **Fix:** add `activeBeneficialReleaseView` to `scout_field` result data or document `get_field_status` as mandatory.
- **Positive:** both reads disclose id/targets/daysRemaining/suppression. **Negative:** after expiry both omit release.

### BEN-07 — Provenance not exposed (Medium)
- **Evidence:** `beneficials.ts#beneficialProvenanceId:221-229` uncalled; register rows `provisional.ts:874`, `source-register.ts:1420` (committed-artifact). **Class:** source-verified + committed-artifact.
- **Fix:** return `beneficialProvenanceId(beneficialId)` in release result and observation view.
- **Positive:** both surface `beneficial-predatory-mite-release-band`. **Negative:** caller provenance cannot relabel band.

### BEN-03 — Floor not observable (Low)
- **Evidence:** `beneficials.ts:66` private; no status publisher. **Class:** source-verified.
- **Fix:** export and include in `observe.ts#get_field_status` catalogue.
- **Positive:** status reports `minSuppression: 0.4`. **Negative:** caller `min_suppression` ignored.

### BEN-09 — Advertised release id not returned (Low)
- **Evidence:** `field-work.ts:1298-1299` vs `:1325-1338`. **Class:** source-verified.
- **Fix:** add `releaseId: result.releaseId` to success data.
- **Positive:** unique id returned. **Negative:** forged id ignored.

### BEN-01 — Per-acre price basis (Low, downgraded)
- **Evidence:** `beneficials.ts:54,157-160`; `observe.ts:285-292` publishes `costCentsPerAcre: 2000`. **Class:** source-verified.
- **Fix:** state "per acre" in `release_beneficials` description.
- **Positive:** description and catalogue agree. **Negative:** caller overrides ignored.

### BEN-05 — Doc misnames live helper (Low)
- **Evidence:** settlement path `agronomy.ts#fieldPestSuppression`→`#cropRelevantBeneficialSuppression`→`beneficialSuppression`→`fieldPestQuality:1166`; `lat.md/precision-agronomy.md:55` names `beneficialFieldFactor`. **Class:** source-verified.
- **Fix:** correct the lat.md line. **Positive:** release changes harvested quality. **Negative:** disabling settlement helper removes effect.

### BEN-06 — No stored target pest; expired rows pruned (Low)
- **Evidence:** `BeneficialRelease` fields; `beneficials.ts:189`. **Class:** source-verified.
- **Fix:** decide history retention; keep cap active-only. **Positive:** two releases unique ids. **Negative:** expired row cannot consume cap.

### BEN-08 — Floor never binds (informational, not a defect)
- **Evidence:** `beneficials.ts:66,367`: efficacy `0.25` → `1−0.25 = 0.75 > 0.4`, so `Math.max(0.4, 0.75) = 0.75`. **Class:** source-verified arithmetic.
- **Fix:** none; document expected behavior. **Positive:** factor is `0.75` while active. **Negative:** a hypothetical efficacy `0.7` would floor at `0.4`, proving `Math.max` (not cap) semantics.

## Now-resolved / reclassified
- **Stale "beneficialFieldFactor only read-only" claim — resolved:** live seam via `cropRelevantBeneficialSuppression`/`beneficialSuppression` reaches settlement (source-verified); BEN-05 is doc drift only.
- **Stale High fixed-price claim — reclassified Low:** per-acre basis honestly published in observable catalogue.
- No source/test/config/catalog/`lat.md/`/golden artifact modified.
