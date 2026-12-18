# Findings and fixes - lacewing

Severity counts: **Critical 0 / High 2 / Medium 3 / Low 13** (18 findings).

Every finding is source-verified unless stated otherwise. No finding is runtime-probed; none was measured in a run. Fixes are proposals only - no source, test, catalog, config or `lat.md/` file was modified.

---

## BEN-W5 - High - A consumed beneficial lot keeps its book value and the input expense is never posted

**Evidence.** `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` returns `{ ...lot, quantity: max(0, lot.quantity - 1) }`; `valueCents` is untouched and a zero-quantity lot is kept. `releaseBeneficials` posts only the per-acre `crop_protection`/`cash` entry. `src/farmbench/engine/scoring.ts#collectRawSums` values NAV inventory as `sum(lot.valueCents)`. Compare `consumeFertilizerInventory`/`applyLimeWorkOrder` in `src/farmbench/engine/crop-operations.ts`, which decrement `valueCents` and post `inventory` credit / expense debit.

**Impact.** Buying a lot is NAV-neutral (cash -> inventory); releasing it never expenses the input, so terminal NAV and profit are overstated by the consumed value, and a zero-quantity lot with positive value persists indefinitely. Bounded per lot (2,200¢ for lacewing) but a real persisted-state inconsistency.

**Fix.** In `consumeBeneficialLot`, take one unit and compute `valueTaken = lot.quantity <= 1 ? lot.valueCents : Math.round(lot.valueCents / lot.quantity)`, return the lot with `quantity - 1` and `valueCents - valueTaken`, dropping it at zero. In `releaseBeneficials`, post a second balanced entry (or extend the existing one) for `valueTaken`: debit `crop_protection`, credit `inventory`.

**Regression - positive.** Consume the last unit of a 1-unit, 2,200¢ lot: no `beneficial:lacewing` lot remains, and NAV falls by the per-acre charge plus 2,200¢.
**Regression - negative.** A release with no matching lot posts no `inventory` entry and leaves `state.inventory` untouched.

---

## BEN-W12 - High - A release after `close_period` becomes a harness fault

**Evidence.** `src/farmbench/tools/registry/finance-tax.ts#close_period` closes the ledger mid-run (M/A/E). `src/farmbench/engine/ledger.ts#postLedgerEntry` then throws a plain `TypeError` for a closed period. `src/farmbench/tools/tool-codes.ts#classifyToolError` maps an uncaught `TypeError` to `HARNESS_ERROR` with `harness: true`, which `src/farmbench/runner/dispatcher.ts` records via `pushHarnessError`.

**Impact.** A legal action sequence (close the books, then release beneficials) produces a harness fault rather than a domain rejection; `PERIOD_CLOSED` is already a registered code.

**Fix.** Pre-check `state.ledger.closed` (and `closedAtTick`) in `releaseBeneficials` and return `{ ok: false, code: 'PERIOD_CLOSED' }`, or make `postLedgerEntry` throw a typed `FarmBenchError('PERIOD_CLOSED')` instead of `TypeError`.

**Regression - positive.** Close the period, then release: envelope `code: 'PERIOD_CLOSED'`, `status: 'rejected'`, `session.harnessErrors` unchanged.
**Regression - negative.** Before the close the same release still posts exactly one balanced entry.

---

## BEN-W1 - Medium - No committed end-to-end regression proves the release changes settled quality/yield

**Evidence.** The committed tests (`tests/beneficial-release.test.ts`, `tests/unit/biofixes-beneficials.test.ts`, `tests/apiary-economics.test.ts`, `tests/unit/midfixes-rest-beneficials.test.ts`) cover tool result data, helper math, the view and lot consumption. None drives `createAgronomySystem`/harvest with a release and compares against a control. The pressure seed is `${seed}:${fieldId}:${cropId}` (`pestPressureComponents`), so a second field is not a bit-identical control. Class: committed-artifact + source-verified.

**Impact.** A future regression could disconnect `fieldPestSuppression` from `fieldPestQuality` or from harvest without any test failing.

**Fix.** Add `tests/unit/lacewing-settlement.test.ts`: one fixed seed, one soybean stand, same field id in both arms; run the agronomy tick with `beneficials: []` and with one active lacewing record; assert `cumulativeQuality` and then `harvestedYieldPerAcre` ordering. Add a corn arm for `corn_rootworm`.

**Regression - positive.** Treated arm has strictly higher `cumulativeQuality` and harvested yield than the control.
**Regression - negative.** The control arm is bit-identical to a pre-beneficials baseline (the optional factor is exactly 1) and a winter-wheat release is refused.

---

## BEN-W6 - Medium - An emptied lot blocks later releases

**Evidence.** `releaseBeneficials` selects the first lot with `productId === 'beneficial:<id>'` (`findIndex`) regardless of quantity, then refuses when `!(lot.quantity >= 1)`. `consumeBeneficialLot` leaves the lot at quantity 0. `get_inventory` still lists it, but the default release call has no way past it except an explicit stocked `lotId`.

**Impact.** After the last unit of a lot is consumed, every later release of that organism without a `lotId` fails `INSUFFICIENT_INVENTORY` even with cash and a stocked lot elsewhere in the array.

**Fix.** Match only lots with `quantity >= 1` (or drop zero-quantity lots in `consumeBeneficialLot`), and when an explicit `lotId` names an empty lot return the blocker in the error data.

**Regression - positive.** Consume the last unit; the next release without `lotId` succeeds as the cash-only path.
**Regression - negative.** Passing an explicitly empty `lotId` still refuses with `INSUFFICIENT_INVENTORY`.

---

## BEN-W7 - Medium - Guild-aggregate narrowing over-credits suppression

**Evidence.** `src/farmbench/engine/pests.ts#pestProfileIdsForPressure` includes every non-provisional profile of a crop whose guild pressure is `> 0`, plus the settled profile. `cropRelevantBeneficialSuppression` takes the minimum pest-specific factor. On soybean with insect pressure, `soybean_aphid` -> 0.7 and `two_spotted_spider_mite` -> 1, so the whole-field factor is 0.7 even when mites are the settled pest.

**Impact.** A lacewing release discounts damage from pests it does not target; efficacy is overstated and the release looks better than its biological target implies.

**Fix.** Carry per-profile pressure (or a target share) and apply the suppression only to the target's share; at minimum, use the settled profile rather than every same-guild profile for the beneficial narrowing.

**Regression - positive.** A mite-only soybean field shows no pest-quality lift from a lacewing release.
**Regression - negative.** An aphid-settled soybean field still lifts by exactly the published factor.

---

## BEN-W2 - Low - The paid 35-day window is truncated at the year boundary

**Evidence.** `releaseBeneficials` stores `untilDay = min(365, day + 34)`; `isActiveBeneficialRelease` also requires `releasedYearIndex === clock.yearIndex`. A day-350 release is active 16 days for the full 2,200¢/acre charge. `lat.md/precision-agronomy.md` documents winter kill, so the truncation may be intentional, but it is neither prorated nor disclosed in the release result.

**Fix.** Either store an absolute expiry ordinal (`yearIndex * 365 + day + persistence - 1`) and honour it, or refuse/prorate releases in the final `persistenceDays` of the year and return the reason and charged amount.

**Regression - positive.** Day-350 release either survives to day 19 of the next year or is refused before charging with an explicit code.
**Regression - negative.** A prior-year record past its window is inactive and does not count against the cap.

---

## BEN-W3 - Low - Release view and tool suppression are not the settlement factor

**Evidence.** `activeBeneficialReleaseView` calls `beneficialFieldFactor(field, clock, profile.targetPestIds[0])` - first target only, with no crop, pressure or stage narrowing. The `release_beneficials` result computes `cropRelevantBeneficialSuppression(..., targetPestIds)` - again with no pressure or stage. Settlement uses `fieldPestSuppression` with `pestProfileIdsForPressure`. The view's doc comment says it is "the same suppression factor settlement uses". The observation does correctly label `beneficialReleases` as an advisory projection.

**Fix.** Compute the published value with `fieldPestSuppression` and the settlement pressure list, or rename it `potentialSuppression`, publish all targets, and state the advisory basis in the result and the doc comment.

**Regression - positive.** For the same state, the view's value equals the settlement factor.
**Regression - negative.** At `grain_fill` or with no insect pressure the view reports no current suppression instead of 0.7.

---

## BEN-W4 - Low - Per-acre cash band charged on top of a per-each input lot

**Evidence.** `releaseBeneficials` always charges `acres × 2,200¢`, then also consumes one `beneficial:lacewing` lot priced 2,200¢/each (`bee_supply.json`). The committed `tests/apiary-economics.test.ts` asserts exactly one unit is consumed per release regardless of acreage.

**Impact.** A lot-backed release costs strictly more than a cash-only release and buys nothing extra; the two bases are unreconciled.

**Fix.** Pick one basis: treat the lot as the input and charge only the application share in cash, or treat the cash charge as the purchase and make the lot provenance-only (zero value). Publish the chosen basis in the tool result and catalog row.

**Regression - positive.** Same field, lot-backed and cash-only releases have the same total economic cost (or a documented difference).
**Regression - negative.** No path charges both the per-acre rate and a per-each lot for the same input.

---

## BEN-W8 - Low - A release is not bound to the stand that justified it

**Evidence.** `BeneficialRelease` stores no crop id; `releaseBeneficials` checks the current stand only at release time. `terminate_crop`, harvest and replant do not clear releases; only a broad-spectrum insecticide and the year boundary retire them. `cropRelevantBeneficialSuppression` therefore consults the release against whatever crop is current.

**Fix.** Stamp `cropId`/`plantingYear` on the release and require a match in settlement, or clear releases on stand termination/replant.

**Regression - positive.** Terminate soybean and plant corn: the old soybean release no longer suppresses.
**Regression - negative.** A release made on the current stand keeps working until expiry.

---

## BEN-W9 - Low - `beneficial` is admitted by the schema but not read by the field handler

**Evidence.** The generated schema takes shared migration keys (`fallbackArgKeysFor` -> `COMMON_TOOL_ARG_KEYS`), which include `beneficial` from `V4_HANDLER_ARG_KEYS`. `release_beneficials.invoke` reads only `beneficialId`/`beneficial_id`. `manage_greenhouse action=beneficials` reads `beneficialId`, `beneficial` and `beneficial_id`.

**Fix.** Read `beneficial` in the field handler, or remove it from this tool's schema.

**Regression - positive.** `{ field_id, beneficial: 'lacewing' }` is either accepted or rejected as `VALIDATION_ERROR` naming `beneficial_id`.
**Regression - negative.** `beneficial_id: 'lacewing'` still succeeds.

---

## BEN-W10 - Low - `inventoryLotId` is admitted but ignored

**Evidence.** `normalizeToolArgKeys` mirrors `lot_id` to both `lotId` and `inventoryLotId`, and the schema publishes `inventoryLotId`. The handler reads only `lotId`/`lot_id`. A caller supplying only `inventoryLotId` gets a successful cash-only release with no lot consumed and no warning.

**Fix.** Accept `inventoryLotId` as a lot-id fallback in the handler, or reject it as unsupported for this tool.

**Regression - positive.** `inventoryLotId` consumes the named lot.
**Regression - negative.** A caller naming a lot never silently gets a cash-only release.

---

## BEN-W11 - Low - `lat.md` credits `beneficialFieldFactor` as the settlement path

**Evidence.** `lat.md/precision-agronomy.md` says `beneficialFieldFactor` "scales pest damage in `fieldPestQuality`". Current source: settlement calls `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`; `beneficialFieldFactor` is used only by `scout_field` and the release view. Class: committed-artifact.

**Fix.** Update the sentence to name `fieldPestSuppression`/`cropRelevantBeneficialSuppression` and describe `beneficialFieldFactor` as the advisory view.

**Regression - positive.** The doc's named symbols match the caller graph.
**Regression - negative.** No statement claims the advisory view settles.

---

## BEN-W13 - Low - Broad-spectrum insecticide silently deletes active releases

**Evidence.** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` filters active releases out for `insecticide-*` products with no notice or alert.

**Fix.** When releases are removed, append a notice with the killed ids and `enablingTool: 'release_beneficials'`.

**Regression - positive.** A broad-spectrum pass removes releases and emits one notice listing them.
**Regression - negative.** A non-insecticide pass, or a pass with no active release, emits no notice.

---

## BEN-W14 - Low - Provisional provenance is opaque

**Evidence.** `release_beneficials` returns `provenanceId: 'beneficial-lacewing-release-band'`, but no agent-reachable tool exposes `PROVISIONAL_REGISTER` rows and `catalogues.beneficials` publishes no confidence/tolerance. `get_observation` publishes `evidenceStatusSummary` (counts only) and can include `provenanceGapReport` only when the runner context sets `includeProvenanceGapReport` - the argument is not in the tool's exported schema - and even that report lists ids without confidence or tolerance.

**Fix.** Add `provenanceId`, `confidence` and `tolerancePct` to `catalogues.beneficials`, or an evidence-status read for the constant.

**Regression - positive.** The catalogue shows the provisional id and `confidence: 'low'`.
**Regression - negative.** A non-provisional profile publishes no provisional tag.

---

## BEN-W15 - Low - `MIN_SUPPRESSION` cannot bind and is not published

**Evidence.** Highest published efficacy is 0.4 (`parasitic_wasp`), so the smallest reachable factor is 0.6; the 0.4 floor is inert. The floor is not in the observation catalogue.

**Fix.** Publish `minSuppression` and add a unit test with a synthetic efficacy > 0.6 to exercise the floor, or document it as a safety rail.

**Regression - positive.** Efficacy 0.7 yields factor 0.4.
**Regression - negative.** Efficacy 0.3 still yields 0.7.

---

## BEN-W16 - Low - The crop gate counts provisional pest profiles that settlement excludes

**Evidence.** `cropRelevantPestIds` filters only `cropIds`; `pestProfileIdsForPressure` and `profileForCropState` skip `provisional: true` unless persisted. A crop whose only relevant guild is provisional can accept a paid release that settlement never credits. For lacewing's targets this is not reachable today (both are non-provisional).

**Fix.** Exclude provisional profiles from `cropRelevantPestIds` (or use the same filter as settlement).

**Regression - positive.** A crop with only a provisional relevant guild refuses the release.
**Regression - negative.** Soybean and corn still accept lacewing.

---

## BEN-W17 - Low - `INSUFFICIENT_INVENTORY` names neither the blocking lot nor the recovery

**Evidence.** The engine returns `{ ok: false, code: 'INSUFFICIENT_INVENTORY' }`; the handler projects only `{ fieldId, beneficialId }`.

**Fix.** Include `productId`, `requestedLotId`, `blockingLotId`, its `quantity` and a recovery hint (a stocked lot id or `order_input`).

**Regression - positive.** The error names the empty lot and suggests a stocked lot id.
**Regression - negative.** A genuinely missing product returns the same code with a product hint rather than a misleading lot hint.

---

## BEN-W18 - Low - The persisted release record omits cost, lot, provenance and target pests

**Evidence.** `BeneficialRelease` has only `id`, `beneficialId`, `releasedYearIndex`, `releasedDay`, `untilDay`. The tool result carries cost/lot/provenance but they are not persisted; targets are re-derived from the current `BENEFICIAL_PROFILES` entry.

**Fix.** Persist `costCents`, optional `lotId`, `provenanceId` and `targetPestIds` on the release (optional fields, legacy-safe), or publish a release-history read derived from the ledger memo and profile version.

**Regression - positive.** After reload, the observation still reports the original cost, lot and targets.
**Regression - negative.** Legacy records without the new fields still load and remain active.
