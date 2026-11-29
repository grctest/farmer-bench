# Findings and fixes — `parasitic_wasp` (re-run, source-verified)

Severity definitions as in the prompt. All findings re-derived from current `src/`; prior report used only for finding-ID continuity. Technical support: **Partially functional**. Economics: **Not verifiable at runtime** (source-only); source arithmetic 40 acres × 2,600¢/acre = 104,000¢ and suppression max(0.4, 1−0.40) = 0.600.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

| ID | Severity | Finding |
|---|---|---|
| BEN-02 | High | Persisted input-lot path unreachable from the public tool |
| BEN-04 | Medium | `scout_field` omits active releases; only the observation view discloses them |
| BEN-07 | Medium | Efficacy-band provenance computed but never exposed for a release |
| BEN-09 | Low | Tool description promises a release id the result never returns |
| BEN-03 | Low | `MIN_SUPPRESSION` floor is private and absent from status views |
| BEN-05 | Low | lat.md names the advisory helper as the settlement helper |
| BEN-06 | Low | No target pest stored on the release; expired rows pruned on next release |
| BEN-01 | Low | Per-acre price basis not stated in the tool description |
| BEN-10 | Low | Duplicate release is accepted and charged again (no idempotency guard) |

---

### BEN-02 — High
- **Evidence:** `beneficials.ts#releaseBeneficials:119-206` accepts `options.lotId` (105-111, 144-156, 187, 194) and consumes a `beneficial:<id>` lot, but the public handler `field-work.ts:1359-1364` passes no options, `registry.ts:339-342` admits only fieldId/beneficialId, and no `beneficial:` product row exists in `catalog/data/products/`. Agent can only use the cash-only path.
- **Class:** source-verified.
- **Fix:** Add `lotId/lot_id` to `release_beneficials` input schema and handler, pass `options` through `releaseBeneficials`, add a `beneficial:parasitic_wasp` product row, and return `lotId`.
- **Positive:** Buy one lot, release with `lotId`; assert lot quantity −1 and exactly one cash debit.
- **Negative:** Forged/absent `lotId` returns `INSUFFICIENT_INVENTORY` with no ledger or field write.


### BEN-04 — Medium
- **Evidence:** `field-work.ts#scout_field:480-695` computes suppression via `beneficialFieldFactor:511` but its result data (648-693) carries no `beneficialReleases`; the view exists only in `observe-alerts.ts#fieldDecisionProjection:1965,2076-2079` injected at `observe.ts:2906-2912`.
- **Class:** source-verified.
- **Fix:** Add `activeBeneficialReleaseView(field, clock)` to the `scout_field` result data, or document `buildObservation`/`get_field_status` as mandatory before release.
- **Positive:** Both reads disclose id, targetPestIds, daysRemaining and suppression for an active release.
- **Negative:** After expiry neither read advertises the release.


### BEN-07 — Medium
- **Evidence:** `beneficials.ts#beneficialProvenanceId:221-229` has no callers anywhere in `src/`; register rows exist as committed artifacts (provisional.ts:865; source-register.ts:1406). `buildObservation` publishes profiles at `observe.ts:299-308` but no provenance id.
- **Class:** source-verified + committed-artifact.
- **Fix:** Return `beneficialProvenanceId(beneficialId)` in the release result and observation view.
- **Positive:** Both surfaces show `beneficial-parasitic-wasp-release-band`.
- **Negative:** A caller-supplied provenance string cannot relabel the band.


### BEN-09 — Low
- **Evidence:** `field-work.ts:1346-1347` says "Returns cost, release id and damage factor"; success data at 1373-1386 contains fieldId, beneficialId, costCents and suppression only. Engine returns `releaseId` at `beneficials.ts:193`.
- **Class:** source-verified.
- **Fix:** Add `releaseId: result.releaseId` to the success data in `field-work.ts#release_beneficials`.
- **Positive:** A unique id is returned and can be cited in later reads.
- **Negative:** A caller-forged id in tool args is ignored.


### BEN-03 — Low
- **Evidence:** `beneficials.ts:66` declares `const MIN_SUPPRESSION = 0.4` (not exported); no status publisher emits it. `observe.ts:299-308` publishes no floor.
- **Class:** source-verified.
- **Fix:** Export the constant and include `minSuppression` in the beneficial catalogue/status view.
- **Positive:** Status reports `minSuppression: 0.4` with source-derived provenance.
- **Negative:** A caller-supplied `min_suppression` argument is ignored.


### BEN-05 — Low
- **Evidence:** `lat.md/precision-agronomy.md:55` names `beneficialFieldFactor`; live settlement uses `agronomy.ts#fieldPestSuppression:440-452` → `cropRelevantBeneficialSuppression` (`beneficials.ts:320-342`) → `beneficialSuppression` (`345-368`) at `agronomy.ts:1148-1165`. `beneficialFieldFactor` is the scouting path (`field-work.ts:511`).
- **Class:** source-verified.
- **Fix:** Correct `lat.md/precision-agronomy.md:55` to cite the live settlement helpers and keep `beneficialFieldFactor` as the advisory read.
- **Positive:** Doc names the helper that reaches `fieldPestQuality` in settlement.
- **Negative:** Disabling the settlement helper removes the quality effect (doc change alone does not).


### BEN-06 — Low
- **Evidence:** `BeneficialRelease` stores beneficialId/day/window only (`beneficials.ts:167-173`); targets come from the profile. `beneficials.ts:189` replaces the list with `[...active, release]`.
- **Class:** source-verified.
- **Fix:** Decide a bounded history policy; keep cap counting active-only and persist an immutable targetPestIds snapshot if audit history is wanted.
- **Positive:** Two releases carry unique ids and correct targets after a tick.
- **Negative:** An expired row cannot consume the six-release cap.


### BEN-01 — Low
- **Evidence:** `beneficials.ts:157-160` charges `field.acres × costCentsPerAcre` (2600¢); `field-work.ts:1346-1347` does not say per acre; `observe.ts:299-308` does publish `costCentsPerAcre`.
- **Class:** source-verified.
- **Fix:** State "per acre" in the `release_beneficials` description.
- **Positive:** Description and catalogue agree on the basis.
- **Negative:** A caller price override is ignored.


### BEN-10 — Low
- **Evidence:** `releaseBeneficials` (`beneficials.ts:119-206`) has no same-day/duplicate check; `field-work.ts:1359-1364` has none; suppression takes the strongest efficacy (`beneficials.ts:362`), so a duplicate buys no extra suppression, only another 2600¢ debit, bounded by the 6-active cap.
- **Class:** source-verified.
- **Fix:** Add a handler-level dedupe on (fieldId, beneficialId, releasedDay) returning a specific non-destructive code, or document that repeats are intentionally chargeable.
- **Positive:** A repeated identical call returns a specific code with no second debit.
- **Negative:** A guarded repeat leaves cash, ledger and field state unchanged.


## Now-resolved / reclassified (do not report as current findings)

- **Stale "beneficialFieldFactor is only a read-only scouting helper" claim — RESOLVED.** Live seam verified through `agronomy.ts#fieldPestSuppression:1148` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` → `fieldPestQuality:1120-1165`; only doc drift (BEN-05) remains. **source-verified**.
- **Stale High "fixed 2,600/2,000¢ flat price" finding — RESOLVED as Low (BEN-01).** Per-acre basis is honestly published at `observe.ts:304`. **source-verified**.
- **Prior claim that suppression is capped at 0.4 — RESOLVED.** `beneficials.ts:287,367` use `Math.max(MIN_SUPPRESSION, 1−efficacy)` (a floor); the prompt's floor formula is reproduced. **source-verified**.
- **Prior "release list lost across tick" claim — RESOLVED.** `beneficials.ts` release records live on `FieldState.beneficials`; `tick.ts#runTick:80-106` does not prune them; `invariants-extra.ts:402-429` checks active ids. **source-verified**.

No source, test, configuration, catalog, `lat.md/`, prompt or golden/reference artifact was modified.
