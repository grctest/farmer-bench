# Findings and fixes — predatory mite

Ranked **Critical / High / Medium / Low**. Every finding is **source-verified** against the current
working tree unless marked otherwise. No finding is runtime-probed: no test, run or provider call
was made. Proposed regressions are scenarios, not results.

Prior-report ids are preserved where the finding persists (BEN-M3 → BEN-05, BEN-M4 → BEN-03).
BEN-M1's old claim (that `predatory_mite` targets the fungal `gray_leaf_spot`) is **no longer
current**: the profile now targets `two_spotted_spider_mite`. Its stale trail survives in
`SOURCE_REGISTER` and in the prompt, which is BEN-01.

Severity counts: **Critical 0, High 1, Medium 4, Low 5.**

---

## BEN-01 — Target in profile contradicts the prompt and `SOURCE_REGISTER` (Medium)

**Evidence:** `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES.predatory_mite`
(`targetPestIds: ['two_spotted_spider_mite']`) versus
`src/farmbench/catalog/source-register.ts` (constant `beneficial-predatory-mite-release-band`,
`applicableRange: 'gray leaf spot releases on corn, central Iowa'`) and
`prompts/plan-prompt/beneficial-04-predatory-mite.md` (“targeting gray_leaf_spot”).
`PEST_PROFILES.two_spotted_spider_mite` is an insect on soybean; `PEST_PROFILES.gray_leaf_spot`
is a disease on corn/corn_early. `beneficialTargetsCrop` refuses a corn field with
`INCOMPATIBLE_BENEFICIAL`.

**Impact:** the identity of the entity is ambiguous. If the intended entity is the prompt's
gray-leaf-spot treatment, it is unreachable (a mite also cannot suppress a fungus); if the
implemented spider-mite treatment is intended, the only published source citation for its efficacy
band describes a different pest and crop. Either way an auditor or agent reading provenance is
misled about what the 2,000¢/acre buys. The product cannot be used on corn at all.

**Fix:** keep the biologically coherent profile and correct its provenance:
in `src/farmbench/catalog/source-register.ts`, change the `beneficial-predatory-mite-release-band`
row's `applicableRange` to `'two-spotted spider mite releases on soybean, central Iowa'`, and update
the prompt/catalog copy that repeats the old target. If the operator actually intends a
gray-leaf-spot product, that is a different biocontrol (microbial), not `predatory_mite`, and needs
its own profile, product row and register entries.

**Regression scenarios:**
- *Positive:* a test asserts every `SOURCE_REGISTER.applicableRange` for a beneficial names a pest
  and crop that appears in its `targetPestIds`/`PEST_PROFILES.cropIds`; a soybean release succeeds
  and its `suppression` is 0.75.
- *Negative:* `release_beneficials {fieldId: <corn field>, beneficialId: 'predatory_mite'}`
  returns `INCOMPATIBLE_BENEFICIAL` and posts no cash.

---

## BEN-02 — Exhausted beneficial lot permanently blocks later releases (High)

**Evidence:** `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` writes
`quantity: Math.max(0, lot.quantity − 1)` and keeps the lot in `state.inventory`.
The next `releaseBeneficials` does
`state.inventory.findIndex(lot => lot.productId === productId && (options.lotId === undefined || …))`
and finds that zero lot first, then rejects with `INSUFFICIENT_INVENTORY` at
`if (lot !== undefined && !(lot.quantity >= 1))`. `assertHistoryAndGradedLots`
(`invariants-extra.ts:2318–2326`) accepts quantity 0, and no registered tool removes an arbitrary
inventory lot. The tool description never mentions `lotId`.

**Impact:** after one successful lot-consuming release (or after buying a 1-unit lot), every later
release on every field is refused even with ample cash, because the exhausted lot shadows the
product. The second cycle of the core loop fails on a hidden state condition. Passing a *new*
positive `lotId` explicitly would work, but an agent cannot discover this.

**Fix:** in `beneficials.ts#releaseBeneficials`, skip non-positive lots in the lookup
(`lot.quantity >= 1`), and in `consumeBeneficialLot` drop the lot when its quantity reaches zero
(`filter(lot => lot.quantity > 0)` after decrement), so the inventory list never keeps a
shadowing empty lot. Add a Night/observation cleanup only if legacy states may already contain one.

**Regression scenarios:**
- *Positive:* buy one `beneficial:predatory_mite` lot, release on field A, then release on field B
  the next day with no `lotId`; both succeed and the second falls back to the cash-only path.
- *Negative:* `release_beneficials {lotId: <explicit exhausted lot>}` still returns
  `INSUFFICIENT_INVENTORY` and posts nothing.

---

## BEN-03 — Per-acre cash charge plus per-each lot consumption, with no inventory expense posting (Medium)

**Evidence:** `beneficials.ts#releaseBeneficials` always computes
`costCents = max(1, round(acres × 2,000))` and always posts `crop_protection` debit / `cash` credit
(lines 168–197); independently it consumes one unit of the matching lot (198).
`consumeBeneficialLot` returns only `inventory`, so no ledger entry reverses the `inventory` asset
that `input-market.ts:1055–1116` debited when the lot was delivered. The catalog row is
`bee_supply.json` `beneficial:predatory_mite` at 2,000¢ **each**. By contrast
`crop-operations.ts#consumeFertilizerInventory` returns `valueCents` which the work-order path
posts. `lat.md/precision-agronomy.md` describes the lot as merely “decremented when present”.

**Impact:** an agent that buys the input and then releases pays twice for the same organisms
(cash band + lot), and the balance sheet keeps a phantom inventory balance while NAV (which sums
lots) drops. On a 40-acre field the release costs 80,000¢ cash and destroys a 2,000¢ asset, versus
80,000¢ without the lot. The lot path is strictly dominated and hidden.

**Fix:** pick one basis. Preferred: in `releaseBeneficials`, when a lot is consumed, waive the
per-acre cash band (or charge only a published release-service fee) and post the consumed lot's
value as `crop_protection` expense / `inventory` credit; when no lot exists keep the current
per-acre cash charge. Alternatively price the lot per acre (`unit: 'ac'`) so one lot covers a
field. Return the basis in the tool result (`priceBasis` already exists) and document `lotId` in
the tool description.

**Regression scenarios:**
- *Positive:* release with a 2,000¢ lot on a 40-acre field posts exactly one cost (the lot value)
  and leaves `inventory` and NAV consistent; release without a lot posts 80,000¢.
- *Negative:* a lot of a different `beneficial:*` product is never consumed, and a release whose
  lot is exhausted falls back to the cash path instead of failing.

---

## BEN-04 — Broad-spectrum insecticide silently deletes paid releases (Medium)

**Evidence:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` lines 1108–1128:
when `effectData.productId` starts with `insecticide-`, `survivingBeneficials` filters out every
release active this year (`release.releasedYearIndex !== completedClock.yearIndex ||
release.untilDay < completedClock.day`), and the field is rewritten with the survivors.
No result field, notice or alert reports the removal; `applySprayWorkOrder` (1339–1380) adds only
residue/contamination bookkeeping. The release tool and scout show only the survivors afterwards.

**Impact:** a spray can destroy up to six paid releases (up to 12,000¢/acre at the cap) with no
disclosure, no alert and no way for an agent to notice except by diffing scout output. It also
contradicts the “non-destructive rejection” expectation for paid state. Note the filter keeps
expired and prior-year records while killing active ones.

**Fix:** have the spray core return the removed release ids (e.g. `beneficialsRemoved`) and add a
bounded notice/alert with `enablingTool: 'release_beneficials'`; document the interaction in the
spray tool description and in `lat.md/precision-agronomy.md`. Optionally refuse the spray unless an
override is passed, or keep the kill but make it visible.

**Regression scenarios:**
- *Positive:* spraying an `insecticide-*` product on a field with two active releases returns both
  ids in `beneficialsRemoved` and emits one notice; scout then shows none.
- *Negative:* a `fungicide-*` spray leaves the releases intact and returns an empty removed list.

---

## BEN-05 — Year-boundary window clamp and silent winter-kill (Low; prior id BEN-M3)

**Evidence:** `beneficials.ts:183` `untilDay: Math.min(365, clock.day + profile.persistenceDays - 1)`
and `isActiveBeneficialRelease` requires
`release.releasedYearIndex === clock.yearIndex`. `clock.ts#advancePhase` rolls day 365 to day 1 of
the next year. No warning is returned by the release tool and no notice is emitted at rollover;
`beneficialExpiryAlerts` only sees active releases.

**Impact:** a release on day 350 lasts 16 days, on day 365 one day, not the advertised 28; the
remaining window is silently lost. An agent planning a late-season release is not told.

**Fix:** store an absolute end coordinate (`absoluteRunDay(clock) + persistenceDays − 1`) or keep
`untilYearIndex`/`untilDay`, and evaluate the window on absolute days in
`isActiveBeneficialRelease`; if a same-year-only window is intended, return the effective
`daysRemaining` and a `windowClampedByYearEnd` reason from the release tool.

**Regression scenarios:**
- *Positive:* a day-350 release stays active for 28 days across the rollover and is still counted by
  the cap predicate.
- *Negative:* a release exactly 28 days old is inactive on day 29, and an expired record never
  suppresses or alerts.

---

## BEN-06 — Release-view suppression is not the settlement suppression (Low)

**Evidence:** `beneficials.ts#activeBeneficialReleaseView` (246–275) computes
`beneficialFieldFactor(field, clock, profile.targetPestIds[0])` and its doc comment claims it is
“the same suppression factor settlement uses”. Settlement instead calls
`cropRelevantBeneficialSuppression(field, cropId, clock, activePestIds)` via
`fieldPestSuppression` (`agronomy.ts:1715`), which additionally requires crop relevance and an
active pressured guild, and handles every target pest, not just the first. The view can therefore
report 0.75 when settlement applies 1 (outside a susceptible stage, or for a multi-target profile
whose second target is the pressured one). `lat.md/precision-agronomy.md` lines 67/69 repeat the
stale description.

**Impact:** advisory overstatement of the release's effect; an agent may renew a release that is
not doing anything. It is explicitly advisory, so severity stays Low.

**Fix:** in `activeBeneficialReleaseView`, call
`cropRelevantBeneficialSuppression(field, field.cropStand?.cropId ?? '', clock, profile.targetPestIds)`
(or publish a clearly named `advisorySuppression`), and correct the doc comment and lat.md.

**Regression scenarios:**
- *Positive:* on a mature soybean stand, the view's suppression equals the settlement factor (1),
  and during grain fill both equal 0.75.
- *Negative:* a release on a non-target field never reports a suppression below 1.

---

## BEN-07 — Release records lack a target/efficacy snapshot and keep expired history (Low)

**Evidence:** `src/farmbench/engine/state/field-state.ts#BeneficialRelease` is only
`{id, beneficialId, releasedYearIndex, releasedDay, untilDay}`. Target pest, efficacy and
persistence are re-derived at read time from the mutable `BENEFICIAL_PROFILES`. Expired records are
kept until the next release overwrites the list with `[...active, release]`
(`beneficials.ts:200`).

**Impact:** a future calibration or retargeting silently rewrites what a past release meant, and
past-season releases vanish the moment a new one is bought. Neither corrupts state, but both make
history unreconstructible.

**Fix:** persist `targetPestIds`, `efficacy` and `provenanceId` on the release record (or a
versioned profile snapshot id), and prune inactive records on the year rollover into a bounded
history rather than dropping them on the next release.

**Regression scenarios:**
- *Positive:* after retargeting the profile in a fixture, a saved release still reports its
  original target and suppression.
- *Negative:* the active cap ignores history records, so six old records do not block a release.

---

## BEN-08 — Provider schema admits caller keys the handler ignores (Low)

**Evidence:** `fallbackArgKeysFor('release_beneficials')` merges `COMMON_TOOL_ARG_KEYS`, which
includes `acres`, `quantity`, `crop`, `species`, `productId` and many others, and
`runner/tool-validation.ts#validateToolArgs` admits them. The handler reads only `fieldId`,
`beneficialId` and `lotId` (`field-work.ts:1731–1741`). `acres` is especially misleading: the
release always prices the whole field (`beneficials.ts:168–171`) and the handler never reads the
caller's acreage.

**Impact:** an agent can express a partial-acre or scoped release that is silently priced across the whole field. No money is minted, but the caller's economics are discarded without an echo.

**Fix:** narrow the fallback surface for this tool (a closed `inputSchema` with only
`fieldId/field_id`, `beneficialId/beneficial_id`, `lotId/lot_id`, `action`, `dry_run`), or echo the
ignored keys in `ignoredArgs` per the ignored-argument policy. If partial acres are intended,
honour them in the engine and cap them at `field.acres`.

**Regression scenarios:**
- *Positive:* `release_beneficials {fieldId, beneficialId, acres: 10}` either charges 10 acres or
  returns `acres` in `ignoredArgs`; the schema no longer advertises `species`/`quantity`.
- *Negative:* an omitted `acres` still charges the full field and the existing per-acre result is
  unchanged.

---

## BEN-09 — Observability and recovery gaps (Low)

**Evidence:** `src/farmbench/tools/registry/observability.ts#getFieldStatus` publishes no beneficial
release or cap state; `MIN_SUPPRESSION` is referenced only inside `beneficials.ts`;
`observe.ts#catalogues.beneficials` omits provisional status and `provenanceId`; the release result
returns a bare `provenanceId` with no tool that resolves evidence status (`catalog/evidence-status.ts`
is not exposed through a tool); `RECORD_CAP_EXCEEDED` carries `{fieldId, beneficialId}` only
(`beneficials.ts:152–154`); and the expiry alert names `release_beneficials` even at the cap.

**Impact:** an agent cannot see the floor, the cap count, or the confidence behind the efficacy
band, and gets no recovery path at the cap. This is friction rather than a broken loop.

**Fix:** add `beneficialReleases` and `activeCount/cap` to `get_field_status`; publish
`minSuppression` and per-profile `provenanceId` + `evidenceStatus` in the observation catalogue
(from `evidenceStatusFor`); return `activeCount`, `cap` and `earliestExpiryDay` in the cap
rejection; choose the enabling tool from the cap state. Surface the top-level
`DUPLICATE_RELEASE` code instead of nesting it.

**Regression scenarios:**
- *Positive:* after six releases, `get_field_status` shows 6/6 and the seventh call returns the
  count, the cap and the earliest expiry day with a correct enabling tool.
- *Negative:* a fresh farm's observation shows `minSuppression: 0.4` and no fabricated releases.

---

## BEN-10 — Economic viability unproven and bounded negative (Medium, evidence gap)

**Evidence:** no committed paired release/no-release harvest reconciliation exists; the efficacy
band is `beneficial-efficacy-unverified` (25% tolerance, low confidence,
`PROVISIONAL_REGISTER`/`SOURCE_REGISTER`). Source-derived bound (stage 4/8): with
`two_spotted_spider_mite#maxYieldLossPct = 0.3` and efficacy 0.25, maximum daily pest-quality
recovery is 0.075; over a ~150-day season one 28-day release raises the 0.22-weighted quality index
by at most ~0.4%, and six releases by at most ~2.4% (≈1,900¢/acre at the 80,500¢/acre soybean
ceiling) against 12,000¢/acre paid. An outbreak floor of 0.45 raises these to ~1.25% and ~6.7%,
still short of cost.

**Impact:** the release is advertised as a profit opportunity (`profit-opportunities.ts` id
`beneficials`, relevance 6) while the bounded arithmetic suggests it cannot pay back. An agent
optimizing NAV is likely to lose money using it. Economics is reported separately from technical
support, as the prompt requires.

**Fix:** either recalibrate (`costCentsPerAcre` down and/or `efficacy` up within a documented band,
with a source review of `beneficial-efficacy-unverified`) or stop advertising the lever until a
paired fixed-seed counterfactual shows a positive NAV delta. Add the paired run as the acceptance
test; do not infer profitability from one seed.

**Regression scenarios:**
- *Positive:* same seed, same opening, twin soybean fields; one release on A; harvest both; A's
  terminal NAV is strictly higher than B's after the 2,000¢/acre cost.
- *Negative:* a release on a crop with no targeted guild is refused before any charge, and a run
  with no release is bit-identical to the current no-release hash.
