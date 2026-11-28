# Findings and fixes — `lacewing` (re-run, source-verified)

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/doc/helper drift). Every finding below was re-derived from current `src/`; none rests on a prior report.

| ID | Severity | Finding |
|---|---|---|
| BEN-02 | High | Persisted input-lot purchase path unreachable from the public tool surface |
| BEN-04 | Medium | `scout_field` omits active releases; only `buildObservation` discloses them |
| BEN-07 | Medium | Efficacy-band provenance is computed but never exposed for a release |
| BEN-03 | Low | `MIN_SUPPRESSION` floor is private and absent from status views |
| BEN-09 | Low | Tool description promises a release id the result never returns |
| BEN-01 | Low (downgraded) | Price is per-acre, not the flat figure in the prompt; catalogue discloses the basis |
| BEN-05 | Low | `lat.md` names `beneficialFieldFactor` as the settlement helper |
| BEN-06 | Low | Release record stores no target pest and prunes expired rows |

### BEN-02 — Persisted input-lot purchase path unreachable (High)

- **Evidence:** `releaseBeneficials` accepts `options.lotId` (`beneficials.ts:105-111,144-156`), but `release_beneficials.invoke` calls it with no options (`field-work.ts:1311-1316`) and `registry.ts:339-342` admits only field/beneficial ids. No `beneficial:<id>` product exists in `catalog/data/products/*.json` (directory-wide grep).
- **Class:** source-verified; no runtime probe.
- **Fix:** `tools/registry/field-work.ts#fieldWorkToolEntries` (`release_beneficials`): add `lotId/lot_id` to handler and to `registry.ts#REQUIRED_ARGS` groups; add purchasable `beneficial:lacewing` rows to the product catalog; return `lotId` on success. Otherwise remove the lot path and `INSUFFICIENT_INVENTORY` from the advertised contract.
- **Positive regression:** order `beneficial:lacewing`, release with `lotId`, assert lot −1 and one ledger debit.
- **Negative regression:** forged `lotId`; assert `INSUFFICIENT_INVENTORY` with no ledger/inventory write.

### BEN-04 — `scout_field` omits active releases (Medium)

- **Evidence:** `field-work.ts:595-646` returns pressure/quality/resistance/advice but no `beneficialReleases`; the view is attached only by `observe-alerts.ts:2079` into `buildObservation`.
- **Class:** source-verified; no runtime probe.
- **Fix:** add `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` to the `scout_field` result data in `field-work.ts#fieldWorkToolEntries`, or document `get_field_status`/`observe` as the mandatory release-status surface.
- **Positive regression:** after release, `scout_field` and `buildObservation` both report id, targets, daysRemaining, suppression.
- **Negative regression:** after expiry both omit the release and no stale suppression is advertised.

### BEN-07 — Provenance computed but not exposed (Medium)

- **Evidence:** `beneficials.ts#beneficialProvenanceId:221-229` has no callers (grep across `src/`). `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` rows exist (`catalog/provisional.ts:856`, `source-register.ts:1392`, committed-artifact) but no tool links a release to them.
- **Class:** source-verified + committed-artifact; no runtime probe.
- **Fix:** include `beneficialProvenanceId(beneficialId)` in the `release_beneficials` result and in `activeBeneficialReleaseView`.
- **Positive regression:** release result and status both return `beneficial-lacewing-release-band`.
- **Negative regression:** caller-supplied `provenance` is echoed in `ignoredArgs` and cannot relabel the band.

### BEN-03 — `MIN_SUPPRESSION` floor not observable (Low)

- **Evidence:** `beneficials.ts:66` module-private; read at `:287` and `:367` only; no status/tool publishes `0.4`.
- **Class:** source-verified.
- **Fix:** export `MIN_SUPPRESSION` and include it in `activeBeneficialReleaseView` / `observe.ts#get_field_status` catalogue.
- **Positive regression:** status reports `minSuppression: 0.4` from the constant.
- **Negative regression:** caller-supplied `min_suppression` is ignored and cannot change the factor.

### BEN-09 — Advertised release id not returned (Low)

- **Evidence:** `field-work.ts:1298-1299` description says "Returns cost, release id and damage factor"; result data (`:1325-1338`) returns cost/suppression only.
- **Class:** source-verified.
- **Fix:** add `releaseId: result.releaseId` to the success data.
- **Positive regression:** result includes a unique `releaseId` matching the persisted record.
- **Negative regression:** a forged `releaseId` in args is ignored; two calls produce distinct ids.

### BEN-01 — Per-acre price basis (Low, downgraded from High)

- **Evidence:** `beneficials.ts:38,157-160` charges acres × 2,200; `observe.ts:285-292` honestly publishes `costCentsPerAcre: 2200`. The misleading-price aspect is resolved by catalogue disclosure; the prompt's flat "2,200¢" is shorthand, not a published contract.
- **Class:** source-verified.
- **Fix:** add "per acre" to the `release_beneficials` description in `field-work.ts` so the tool alone states the basis.
- **Positive regression:** tool description and catalogue agree on the per-acre basis.
- **Negative regression:** caller-supplied `acres`/`costCents` overrides are ignored; engine-derived charge posts once.

### BEN-05 — Documentation misnames the live helper (Low)

- **Evidence:** settlement is `agronomy.ts#fieldPestSuppression` → `#cropRelevantBeneficialSuppression` → `beneficials.ts#beneficialSuppression` → `fieldPestQuality` (`agronomy.ts:1166`). `lat.md/precision-agronomy.md:55` names `beneficialFieldFactor` instead. The seam is live; this is doc drift only.
- **Class:** source-verified.
- **Fix:** correct `lat.md/precision-agronomy.md#Beneficial insects` to name `cropRelevantBeneficialSuppression` as the settlement path and `beneficialFieldFactor` as the scouting projection.
- **Positive regression:** a release changes harvested quality while scouting reads the same factor.
- **Negative regression:** disabling the settlement helper removes the quality response.

### BEN-06 — No stored target pest; expired rows pruned (Low)

- **Evidence:** `BeneficialRelease` stores id/beneficialId/dates; targets derive from `isBeneficialId`; `beneficials.ts:189` writes `[...active, release]`.
- **Class:** source-verified.
- **Fix:** decide explicitly whether expiry history is retained; if so, cap retained rows and keep cap on active-only counts.
- **Positive regression:** two releases yield unique ids and both active ones suppress.
- **Negative regression:** expired row cannot consume the cap and leaves no stale suppression.

## Now-resolved / reclassified (verified against current source)

- **Stale "beneficialFieldFactor is only a read-only scouting helper" claim — resolved:** `cropRelevantBeneficialSuppression`/`beneficialSuppression` are live inputs to `fieldPestQuality` (source-verified). BEN-05 is now doc drift only, not a dead seam.
- **Stale High "advertised fixed price is false" — reclassified to Low:** the agent-facing catalogue publishes `costCentsPerAcre`, so an agent can price the release correctly (source-verified). No commit fixed the per-acre math; the misleading aspect was resolved by disclosure.
- No source, test, config, catalog, `lat.md/` or golden/reference artifact was modified by this audit.
