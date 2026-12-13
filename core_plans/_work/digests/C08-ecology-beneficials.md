# Digest C08 - ecology-beneficial-pests-weeds
Scope: 4 audits (beneficial release family). Severity totals: C0 H0 M4 L17 I0.
Audits digested: lacewing, lady-beetle, parasitic-wasp, predatory-mite

## Clusters
### K1. Settlement suppression is narrowed to the single settled pest profile while the release result advertises full suppression (4 Medium; 4 findings across 4 audits)
- Root cause: Harvest settlement calls `fieldPestSuppression(field, cropId, clock, [settledProfile.id])`, so only the one guild that `profileForCropState` modelled that day can be suppressed. A release targeting another pressured guild is inert at settlement, yet the `release_beneficials` result computes `suppression` from the release's own target ids and reports an effect that may never settle. This is source-verified, not re-probed at runtime.
- Modules/files: `beneficials`, `agronomy`, `pests`, `field-work`; `src/farmbench/engine/agronomy.ts:1687` (settlement call site), `src/farmbench/engine/pests.ts#profileForCropState` (514-561), `src/farmbench/tools/registry/field-work.ts` (1786-1791, `cropRelevantBeneficialSuppression` result path), `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` (335-355), `src/farmbench/engine/beneficials.ts#beneficialFieldFactor`.
- Representative findings: `entity-readiness/beneficial/lacewing#LW-01` - Settlement applies the release only when the settled profile is a target; `entity-readiness/beneficial/lady-beetle#LB-01` - Settlement applies the release only when the settled profile is the target; `entity-readiness/beneficial/parasitic-wasp#PW-01` - Settlement applies the release only when the settled profile is a target; `entity-readiness/beneficial/predatory-mite#PM-01` - Settlement applies the release only when the settled profile is the target (the report names `corn_rootworm` even though `BENEFICIAL_PROFILES.predatory_mite` targets `gray_leaf_spot`, an audit inconsistency).
- Fix sketch: in `agronomy.ts` pass every pressured guild id (or apply each active release's per-guild factor before profile selection), keeping `fieldPestSuppression`'s `activePestIds` narrowing as a filter rather than a single-id gate. Alternatively return `settledPestProfileId` plus a `suppressionApplies` flag from the release handler and never publish the release's own nominal factor as if it settled.
- Acceptance: corn/soybean field with two pressured guilds and a release targeting the non-settled guild still gets the release's suppression credited at harvest; a field with no release is bit-identical, and a release with no target guild present makes no suppression claim.
- Priority: P1 - the agent is shown an effect that may never settle, which corrupts release decisions and harvest expectations for every beneficial.

### K2. Per-acre release band and per-each catalog lot both charge for one release (4 Low; 4 findings across 4 audits)
- Root cause: `releaseBeneficials` charges `acres * costCentsPerAcre` and separately consumes a `beneficial:<id>` inventory lot priced at the same cents-per-unit with unit `each`, with no offset between the two pricing authorities. The `bee_supply` catalog rows and the per-acre band are the same money expressed twice.
- Modules/files: `beneficials`, `catalog`; `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-175, 202), `src/farmbench/catalog/data/products/bee_supply.json` (lady-beetle 66-79 @1800c, lacewing 81-94 @2200c, parasitic-wasp 96-109 @2600c, predatory-mite 111-124 @2000c), `src/farmbench/engine/beneficials.ts#beneficialInputProductId`, `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`.
- Representative findings: `entity-readiness/beneficial/lacewing#LW-02` - Per-acre release band vs per-each input lot; `entity-readiness/beneficial/lady-beetle#LB-02` - Per-acre release charge does not account for a consumed per-each input lot; `entity-readiness/beneficial/parasitic-wasp#PW-02` - Per-acre release charge ignores a consumed per-each input lot; `entity-readiness/beneficial/predatory-mite#PM-02` - Per-acre release charge ignores a consumed per-each input lot.
- Fix sketch: let a consumed lot offset the cash charge in `releaseBeneficials`, or stop consuming the lot and sell it in per-acre units so exactly one authority prices a release. The handler already discloses `priceBasis: 'per_acre'` and `acres` (lady-beetle report), so the disclosure half exists; the charge half does not.
- Acceptance: one lot plus 10 acres produces one charge and one decrement; with no lot the per-acre charge is unchanged, and a rejected release consumes no lot.
- Priority: P1 - direct double charge of the player's cash and inventory on every release with a lot present.

### K3. Persistence window is inclusive, adding one extra active day, and is clamped at the year boundary (4 Low; 4 findings across 4 audits)
- Root cause: `untilDay` is stored as `min(365, day + persistenceDays)` while activity tests `day <= untilDay`, giving persistence+1 active days (36/31/26/29 for the four beneficials) and silently shortening late-season releases at the day-365 clamp. `isActiveBeneficialRelease` also requires the same `yearIndex`, so a clamped release never carries into the next year.
- Modules/files: `beneficials`; `src/farmbench/engine/beneficials.ts` (78-87 `isActiveBeneficialRelease`, 187 `untilDay` assignment), `BENEFICIAL_PROFILES.persistenceDays` (lady-beetle 30, lacewing 35, parasitic-wasp 25, predatory-mite 28).
- Representative findings: `entity-readiness/beneficial/lacewing#LW-04` - Inclusive window and year-boundary clamp; `entity-readiness/beneficial/lady-beetle#LB-04` - Inclusive window gives 31 active days; `entity-readiness/beneficial/parasitic-wasp#PW-04` - Inclusive window gives 26 active days; `entity-readiness/beneficial/predatory-mite#PM-04` - Inclusive window gives 29 active days.
- Fix sketch: use `day + persistenceDays - 1` for `untilDay`, or keep the boundary and publish the active-day count and clamp in the release result and view (`activeBeneficialReleaseView`). Assert the same arithmetic in `isActiveBeneficialRelease`.
- Acceptance: a release on day 100 is inactive on day 100+persistence; a release on day 340 stays within the year and never activates next year, and the result states the effective window.
- Priority: P2 - off-by-one and late-season truncation are real but bounded; no ledger impact.

### K4. Release expiry is not surfaced by alerts; it is poll-only (4 Low; 4 findings across 4 audits)
- Root cause: `observe-alerts.ts` has no beneficial block at all - releases are published only through `activeBeneficialReleaseView` in the field observation (line 3851) - so expiry is visible only by re-scouting, and `daysRemaining: 0` cannot distinguish "expired today" from "just expired".
- Modules/files: `observe-alerts`, `beneficials`, `observe`; `src/farmbench/engine/observe-alerts.ts` (3447 field block, no beneficial alert), `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (275), `src/farmbench/engine/observe.ts` (3851).
- Representative findings: `entity-readiness/beneficial/lacewing#LW-05` - No expiry alert; `entity-readiness/beneficial/lady-beetle#LB-05` - No expiry alert; `entity-readiness/beneficial/parasitic-wasp#PW-05` - No expiry alert; `entity-readiness/beneficial/predatory-mite#PM-05` - No expiry alert.
- Fix sketch: add a beneficial block beside the field alerts in `observe-alerts.ts` that raises at <= 3 days remaining and on expiry, with `release_beneficials` as the enabling tool and a stable alert id; publish `untilDay - day + 1` while active from `activeBeneficialReleaseView`.
- Acceptance: a release with one day left yields an alert naming `release_beneficials`; no releases yields no alert, and an expired release alerts exactly once per expiry day.
- Priority: P2 - usability gap; the player silently loses suppression.

### K5. Release view reports one suppression factor for the whole target list, computed from the first target (1 Low; 1 finding in lacewing)
- Root cause: `activeBeneficialReleaseView` publishes `targetPestIds: profile.targetPestIds` but computes `suppression` via `beneficialFieldFactor(field, clock, profile.targetPestIds[0])`. For multi-target lacewing, or when several releases are active, the row can attribute another release's efficacy to this one.
- Modules/files: `beneficials`; `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (275), `src/farmbench/engine/beneficials.ts#beneficialFieldFactor`, `BENEFICIAL_PROFILES.lacewing.targetPestIds` (`soybean_aphid`, `corn_rootworm`).
- Representative findings: `entity-readiness/beneficial/lacewing#LW-06` - Suppression reported for the first target only.
- Fix sketch: publish a per-target suppression map from this release's own efficacy and profile targets instead of a single scalar derived from `targetPestIds[0]`; keep a scalar for compatibility only if it is the min over the map.
- Acceptance: lady-beetle plus lacewing active -> the lacewing row reports its own per-target factor (0.7 for its targets), not the lady-beetle-derived 0.65; an unknown profile reports suppression 1 with empty targets.
- Priority: P2 - display/attribution defect, no settlement impact, single audit only.

### K6. `lat.md` attributes settlement suppression to the scouting helper `beneficialFieldFactor` (4 Low; 4 findings across 4 audits)
- Root cause: `lat.md/precision-agronomy.md` line 65 says `beneficialFieldFactor` scales pest damage in `fieldPestQuality`, but the settlement path is `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`; `beneficialFieldFactor` is the scouting read in `field-work.ts` (789). Both symbols exist; the doc collapses them into one.
- Modules/files: `lat.md/precision-agronomy.md:65`, `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`, `src/farmbench/engine/beneficials.ts#beneficialFieldFactor`, `src/farmbench/tools/registry/field-work.ts` (789).
- Representative findings: `entity-readiness/beneficial/lacewing#LW-03` - `lat.md` attributes settlement suppression to `beneficialFieldFactor`; `entity-readiness/beneficial/lady-beetle#LB-03` - same; `entity-readiness/beneficial/parasitic-wasp#PW-03` - same; `entity-readiness/beneficial/predatory-mite#PM-03` - same.
- Fix sketch: in `precision-agronomy.md` name both symbols with their real callers - `cropRelevantBeneficialSuppression` (via `fieldPestSuppression`) on the settlement path and `beneficialFieldFactor` for the scouting read.
- Acceptance: every settlement claim in the doc resolves to a symbol on the `fieldPestQuality`/settlement call path; a doc naming a helper with no settlement caller fails the lat link audit.
- Priority: P2 - documentation correctness; misleading for anyone tracing suppression.

## Cross-cutting root causes
- Single-guild narrowing at settlement - K1: `[settledProfile.id]` at `agronomy.ts:1687` defeats multi-target releases from `BENEFICIAL_PROFILES`; the result path and settlement path disagree on which guilds count.
- Two pricing authorities for one release - K2: per-acre band in `releaseBeneficials` vs per-each `bee_supply` lots; no offset or unit reconciliation.
- Off-by-one day arithmetic plus year clamp - K3: shared `untilDay = min(365, day + persistence)` and `day <= untilDay` in `isActiveBeneficialRelease`.
- Lifecycle not wired into alerts - K4: no beneficial block in `observe-alerts.ts`, so expiry is poll-only.
- Release view aggregates instead of attributing - K5: first-target scalar in `activeBeneficialReleaseView`.
- Doc symbol drift - K6: `precision-agronomy.md` conflates scouting and settlement helpers.

## Backlog overlap hints
- beneficial / crop-completion engine-change - likely overlaps CORE_BACKLOG modules: B094, B096, B098, B100 ("suppression math, pest-pressure modelling and harvest settlement are core-owned"); K1 and K5 are exactly that core work.
- beneficial / catalog-decision - likely overlaps CORE_BACKLOG modules: B095, B097, B099, B101 ("beneficial product rows do not exist... cash-only purchasing"); K2 shows rows now exist in `bee_supply.json`, so these items are stale or need an owner decision on the per-acre vs per-each pricing model.

## Context notes
- Every finding in this chunk is source-verified with no runtime probe; none has been re-probed at runtime. K1, K2, K3 and K4 are replicated across all four audits with identical file/line evidence, which makes them high-confidence engine defects rather than per-entity quirks.
- `lacewing` is the richest audit (6 findings, adds LW-06/K5); the other three report 5 each. `parasitic-wasp` and `predatory-mite` findings are near-verbatim copies of the lady-beetle set.
- Audit inconsistency: `PM-01` describes the settled profile as `corn_rootworm` while `BENEFICIAL_PROFILES.predatory_mite.targetPestIds` is `gray_leaf_spot` - the rationale text appears copied from the wasp audit and should be re-derived before planning.
- Stale backlog claim: CORE_BACKLOG B095/B097/B099/B101 assert beneficial product rows do not exist, but `bee_supply.json` now carries four `beneficial:*` lots - an owner decision is needed on whether lots stay per-each or become per-acre.
- `lat.md/precision-agronomy.md` line 65 was read directly and does attribute the factor to `beneficialFieldFactor`; the settlement call chain (`fieldPestSuppression` -> `cropRelevantBeneficialSuppression`) is confirmed in `beneficials.ts:335-355`.
