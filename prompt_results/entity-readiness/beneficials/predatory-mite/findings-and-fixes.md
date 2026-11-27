# Findings and fixes — `predatory_mite`

Severity ranking: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

| ID | Severity | Finding |
|---|---|---|
| BEN-01 | High | Advertised fixed release price is actually a per-acre rate |
| BEN-02 | High | Persisted input-lot path is unreachable from the public tool surface |
| BEN-03 | Medium | MIN_SUPPRESSION is a private constant with no observation caller |
| BEN-04 | Medium | scout_field does not disclose active releases; only buildObservation does |
| BEN-07 | Medium | Efficacy provenance is computed but never exposed to the agent |
| BEN-08 | Medium | MIN_SUPPRESSION floor never binds for this entity |
| BEN-05 | Low | Design doc and prompt premise conflate beneficialFieldFactor with the settlement path |
| BEN-06 | Low | Release record stores no target pest and expired releases are pruned, not retained |

### BEN-01 — Advertised fixed release price is actually a per-acre rate (High)

- **Evidence:** beneficials.ts:30/38/46/54 `costCentsPerAcre`; `releaseBeneficials` charges `Math.round(field.acres * profile.costCentsPerAcre)` at beneficials.ts:157-160. Opening field is 40 acres (catalog/data/parcels.json `home_place_40`).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Either publish the cost as `costCentsPerAcre` in every agent-facing surface (`release_beneficials` description at field-work.ts:1212-1213, `get_field_status` catalogue at observe.ts:275-282) or change `releaseBeneficials` to charge a flat `profile.costCents` when the prompt's fixed-price contract is intended; update `lat.md/precision-agronomy.md#Beneficial insects` to match.
- **Positive regression:** Release on a 40-acre field; assert posted `costCents` equals the published per-acre figure times 40 AND that the tool description quotes the same basis.
- **Negative regression:** Call with a caller-supplied `costCents`/`acres` override; assert it is ignored and the engine-derived per-acre charge posts exactly once.

### BEN-02 — Persisted input-lot path is unreachable from the public tool surface (High)

- **Evidence:** `releaseBeneficials` accepts `options.lotId` (beneficials.ts:105-111, 144-156), but the `release_beneficials` handler calls it with no options (field-work.ts:1225-1230) and the exported schema/alias groups admit only field/beneficial ids (registry.ts:339-342). No `beneficial:<id>` product exists in `catalog/data/products/*.json`; `order_input` requires a catalog product (inputs.ts:154-158).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Add `lotId`/`lot_id` to the `release_beneficials` handler and REQUIRED/tool-fallback schema groups, add purchasable `beneficial:<id>` rows to the product catalog (and supplier policy), and return `lotId` on success; otherwise remove the lot path and the INSUFFICIENT_INVENTORY code from the advertised contract.
- **Positive regression:** `order_input beneficial:lacewing` (or wasp/mite), then `release_beneficials` with `lotId`; assert lot quantity decremented by exactly 1 and cash debited once.
- **Negative regression:** Call `release_beneficials` with a forged/foreign `lotId`; assert `INSUFFICIENT_INVENTORY` with no ledger or inventory write.

### BEN-03 — MIN_SUPPRESSION is a private constant with no observation caller (Medium)

- **Evidence:** `const MIN_SUPPRESSION = 0.4` at beneficials.ts:66 is not exported; it is read only by `beneficialFieldFactor` (287) and `beneficialSuppression` (367). No status/tool publishes the floor.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Export `MIN_SUPPRESSION` and include it in `activeBeneficialReleaseView` / `get_field_status` (`beneficials` catalogue) so the floor is agent-visible and testable.
- **Positive regression:** Status read reports `minSuppression: 0.4` from the exported constant.
- **Negative regression:** Mutate a caller-supplied `min_suppression` in tool args; assert it is echoed in `ignoredArgs` and never changes the computed factor.

### BEN-04 — scout_field does not disclose active releases; only buildObservation does (Medium)

- **Evidence:** `scout_field` (field-work.ts:356-599) returns pressure/quality/resistance/advice but no `beneficialReleases`. The release view is attached only by `fieldDecisionProjection` (observe-alerts.ts:2073) merged into `buildObservation` (observe.ts:2473).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Add `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` to the `scout_field` result data at field-work.ts:558-599, or document that `get_field_status`/`observe` is the mandatory release-status surface.
- **Positive regression:** After releasing, `scout_field` and `get_field_status` both report id, target pests, daysRemaining, suppression and enablingTool.
- **Negative regression:** After expiry, assert both reads omit the release and no stale suppression is advertised.

### BEN-07 — Efficacy provenance is computed but never exposed to the agent (Medium)

- **Evidence:** `beneficialProvenanceId` (beneficials.ts:221-229) has no callers (grep across `src/`). The `release_beneficials` result (field-work.ts:1235-1252) returns cost/suppression only; `get_field_status` (observe.ts:275-282) returns id/targets/efficacy/cost/persistence but no register id.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Include `beneficialProvenanceId(beneficialId)` in the tool result and observation view, linking to the provisional/source register rows.
- **Positive regression:** Release result and status both return the provenance id for the chosen beneficial.
- **Negative regression:** Assert a caller-supplied `provenance` string is echoed in `ignoredArgs` and cannot relabel the band.

### BEN-08 — MIN_SUPPRESSION floor never binds for this entity (Medium)

- **Evidence:** Highest efficacy for `predatory_mite` is 0.25 -> `Math.max(0.4, 0.75)` = 0.75; the floor branch at beneficials.ts:367 is unreachable for this profile (and for all four published profiles, max 0.4 -> 0.6).
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Add a calibration test that exercises a profile with efficacy > 0.6, or document the floor as a guard that current profiles never trigger and remove the prompt claim that it is exercised by this entity.
- **Positive regression:** Inject a test profile with efficacy 0.8; assert suppression is floored at 0.4, not 0.2.
- **Negative regression:** Release `predatory_mite`; assert factor is exactly 0.75 and the floor branch is not hit (coverage assertion).

### BEN-05 — Design doc and prompt premise conflate beneficialFieldFactor with the settlement path (Low)

- **Evidence:** Settlement uses `fieldPestSuppression` (agronomy.ts:441-453) -> `cropRelevantBeneficialSuppression` (beneficials.ts:320-342) -> `beneficialSuppression` (345-368), fed to `fieldPestQuality` at agronomy.ts:1166-1170. `beneficialFieldFactor` (beneficials.ts:268-288) is called only by `scout_field` (field-work.ts:424) and `activeBeneficialReleaseView` (beneficials.ts:260). `lat.md/precision-agronomy.md:55` claims it scales settlement damage.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Correct `lat.md/precision-agronomy.md#Beneficial insects` to name `cropRelevantBeneficialSuppression`/`fieldPestSuppression` as the live settlement path and `beneficialFieldFactor` as the scouting/observation projection.
- **Positive regression:** A release changes harvested quality in a harvest settlement while scouting reads the same factor.
- **Negative regression:** Disable the settlement helper (test double); assert harvest quality no longer responds even though scouting still reports a factor.

### BEN-06 — Release record stores no target pest and expired releases are pruned, not retained (Low)

- **Evidence:** `BeneficialRelease` (field-state.ts:287-293) stores only id/beneficialId/year/day/untilDay; targets are derived via `isBeneficialId` (beneficials.ts:249-251). `releaseBeneficials` writes `beneficials: [...active, release]` (beneficials.ts:189), dropping expired rows on the next release; `runTick` (tick.ts:80-106) has no release mutation.
- **Evidence class:** source-verified (direct read); no runtime probe.
- **Fix (exact file/symbol):** Persist `targetPestIds` on `BeneficialRelease` (or document derivation) and decide explicitly whether expired history is retained; if retained, cap the list and keep the cap on active-only counts.
- **Positive regression:** Two releases in one field; assert both ids are unique, active ones both suppress, and the oldest remains readable if history retention is the contract.
- **Negative regression:** Release on day 1, advance past `untilDay`, release again; assert expired record cannot consume the six-release cap and no stale suppression survives.

## Notes on non-findings

- Scope guardrails were respected: crops, sprayers, labour, buyers and programs were read only where this entity's loop directly depends on them.
- No source, test, config, catalog, `lat.md/` or golden/reference artifact was modified.
