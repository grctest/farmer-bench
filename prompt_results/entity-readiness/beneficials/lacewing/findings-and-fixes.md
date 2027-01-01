# Findings and fixes — lacewing release

Re-derived on 2026-12-28 from current source. Evidence class:
`source-verified` (no runtime probe authorised). Severity is relative to this
entity's end-to-end loop.

## Resolved items (re-verified in current source; NOT open)

- Dead settlement path — the live seam is now
  `beneficialSuppression` → `cropRelevantBeneficialSuppression` →
  `agronomy.ts#fieldPestSuppression` → `fieldPestQuality`; only
  `beneficialFieldFactor` remains the scouting read.
- `MIN_SUPPRESSION` is exported (`beneficials.ts:63`).
- Provenance is exposed via `beneficialProvenanceId` in the release result,
  observation catalogue, and `activeBeneficialReleaseView`.
- `releaseId` is returned; `lotId` is returned; same-day duplicate release is
  refused before charging (`field-work.ts:1897-1910`).
- `lotId`/`lot_id` is forwarded to `options` and admitted by the generated
  schema (`input-schema-fallbacks.json['tools']['release_beneficials']`).
- Suppression is floored by `Math.max(MIN_SUPPRESSION, 1 − efficacy)`.

## Open findings

| ID | Severity | Finding | Fix (file / symbol) |
|---|---|---|---|
| LW-01 | High | `consumeBeneficialLot` decrements a lot's `quantity` but never reduces its `valueCents`; `scoring.ts#collectRawSums` sums `lot.valueCents` regardless of quantity, so a consumed `beneficial:lacewing` lot keeps its full 2,200¢ book value in NAV forever. | `src/farmbench/engine/beneficials.ts#consumeBeneficialLot`: use the canonical `consumeInventoryQuantity(state.inventory, lot.id, 1)` (or pro-rate `valueCents` by `take/quantity` and remove a fully consumed lot). Add an invariant that no zero-quantity lot carries `valueCents > 0`. |
| LW-02 | Medium | The default (lotId-omitted) path uses `inventory.findIndex(productId)` and rejects when the first matching lot has `quantity < 1`. After an agent consumes its only `beneficial:lacewing` lot, every later release without `lotId` fails `INSUFFICIENT_INVENTORY` even when cash or another positive lot exists — the "legacy cash-only path" is permanently poisoned by the zero-quantity lot. | `src/farmbench/engine/beneficials.ts#releaseBeneficials`: select the first matching lot with `quantity >= 1` (`findIndex(lot => lot.productId === productId && lot.quantity >= 1 && ...)`), or treat `quantity < 1` as "no lot" instead of refusing. |
| LW-03 | Medium | A pest-threshold alert (`pestObservationAlerts`) names only `enablingTool: 'spray_field'`; a compatible biological is never offered, steering an alert-following agent to chemistry for a pest lacewing covers. | `src/farmbench/engine/pests.ts#pestObservationAlerts`: when `cropRelevantBeneficialSuppression`/`BENEFICIAL_PROFILES` has a compatible target for the profiled pest, add an additional `release_beneficials` alert (or `enablingTools: ['spray_field','release_beneficials']`) rather than hard-coding `spray_field`. |
| LW-04 | Low | The release charges the per-acre band (`2,200 × acres`) while the catalog input product `beneficial:lacewing` is priced `2,200¢` per `each`. Buying the lot and then releasing pays both the lot price and the per-acre band. | Align the unit of `src/farmbench/catalog/data/products/bee_supply.json` row `beneficial:lacewing` with the release band (e.g. `per_acre`), or credit/consume the lot's value so the release charge is not duplicated. |
| LW-05 | Low | `untilDay = Math.min(365, day + 34)` truncates a late-season window (day 332–365) but the full per-acre band is charged and the release result does not report the truncation. `windowTruncated` exists only in the view. | `src/farmbench/engine/beneficials.ts#releaseBeneficials`: return `windowTruncated`/`effectiveDays` on `BeneficialResult` (or pro-rate `costCents`); mirror it in the `field-work.ts#release_beneficials` success payload. |
| LW-06 | Low | `lat.md/precision-agronomy.md#Beneficial insects` (line 67) still says `beneficialFieldFactor` "scales pest damage in `fieldPestQuality`"; the live settlement factor is `fieldPestSuppression`. | Update that sentence to name `fieldPestSuppression`/`cropRelevantBeneficialSuppression` as the settlement path and keep `beneficialFieldFactor` as the advisory read. |
| LW-07 | Low | A second release of the same beneficial on a later day inside the active window is allowed and fully charged, but `beneficialSuppression` takes the strongest active efficacy, so it adds no suppression (it only extends the window). | `src/farmbench/tools/registry/field-work.ts#release_beneficials` (or `beneficials.ts#releaseBeneficials`): reject or label an already-active same-beneficial release, or return `marginalSuppression: 0` with a note. |
| LW-08 | Low | `release_beneficials` refusal payloads are thin: `UNKNOWN_PRODUCT` does not list valid ids, and `NO_ACTIVE_CROP`/`INCOMPATIBLE_BENEFICIAL`/`RECORD_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS`/`INSUFFICIENT_INVENTORY` return only `{fieldId, beneficialId}` with no reason or recovery tool. | `field-work.ts#release_beneficials`: add `validBeneficialIds` (from `Object.keys(BENEFICIAL_PROFILES)`) and an `enablingTool`/`reason` on refusals. |
| LW-09 | Low | The success payload's `suppression` is computed from the profile's own `targetPestIds`, not from the field's pressured guilds, so it can report `0.7` when settlement is neutral because pest pressure is zero. | `field-work.ts#release_beneficials`: reuse `pestProfileIdsForPressure` or label the field `advisoryEfficacyFactor` vs `settlementSuppression`. |
| LW-10 | Low | Three small seams: (a) `releaseBeneficials` writes `[...active, release]`, dropping expired history; (b) `invariants-extra.ts` validates `untilDay` and the active cap but not `releasedDay` (1..365) or `releasedYearIndex` (≥0); (c) `beneficialFieldEligibility` omits cash/inventory checks so it can say `eligible: true` for a release that will fail funding. | `beneficials.ts#releaseBeneficials`: append to the full releases array; `invariants-extra.ts:537`: add the two day bounds; `beneficials.ts#beneficialFieldEligibility`: add cash/`state.inventory` when the caller supplies state or document the omission. |

## Required regression scenarios per finding

### LW-01 — consumed lot value written down

- Positive: purchase 1 `beneficial:lacewing` lot, release on a 10-acre field,
  and `get_nav_breakdown` inventory equals `0` (lot removed) or pro-rated
  value; NAV falls by the release band plus the lot value.
- Negative: a lot still in inventory is priced unchanged; a release with no
  lot leaves inventory NAV untouched.

### LW-02 — zero-quantity lot does not block the cash path

- Positive: after consuming the only lot, a later release of the same
  beneficial on a field with sufficient cash succeeds (using cash) and charges
  `2,200 × acres`.
- Negative: passing an explicit exhausted `lotId` still returns
  `INSUFFICIENT_INVENTORY` without charging.

### LW-03 — threshold alert offers the biological

- Positive: a scouted soybean field with above-threshold `soybean_aphid`
  pressure produces an alert that includes `release_beneficials`.
- Negative: a crop/pest with no compatible published beneficial does not
  advertise `release_beneficials`.

### LW-04 — no double charge for a consumed lot

- Positive: after `order_input` buys 1 `beneficial:lacewing` unit, a release on
  a 40-acre field has one economic price (band alone, or band less lot value);
  total outlay does not exceed the intended treatment cost.
- Negative: a release with no lot still charges `2,200 × acres` and succeeds.

### LW-05 — truncated window

- Positive: a lacewing release at day 350 returns `windowTruncated: true` and a
  shorter `effectiveDays` or pro-rated `costCents`.
- Negative: a day-1 release returns `windowTruncated: false`, `effectiveDays:
  35` and `costCents === 2,200 × acres`.

### LW-06 — documentation accuracy

- Positive: `lat.md/precision-agronomy.md#Beneficial insects` names
  `fieldPestSuppression`/`cropRelevantBeneficialSuppression` as the settlement
  path.
- Negative: the same section still presents `beneficialFieldFactor` as the
  settlement factor (fails a doc-consistency check).

### LW-07 — duplicate active beneficial

- Positive: a second release while an active lacewing exists returns a
  specific refusal or a `marginalSuppression: 0` note and does not silently
  charge for zero extra effect.
- Negative: releasing again after expiry succeeds, charges the band and raises
  suppression from 1 to 0.7.

### LW-08 — actionable refusals

- Positive: `release_beneficials` with `beneficialId: 'nope'` returns
  `UNKNOWN_PRODUCT` plus the valid id list, and refusal data names an enabling
  tool.
- Negative: a valid call under the cap does not include the refusal-only
  fields.

### LW-09 — settlement-accurate suppression readout

- Positive: a release on a soybean field with zero insect pressure returns a
  `settlementSuppression: 1` (or labels the reported factor advisory).
- Negative: a release on a soybean field with active aphid pressure returns
  `settlementSuppression: 0.7`.

### LW-10 — history retention, invariants, eligibility

- Positive: after a release expires and a new one is made, the earlier release
  id is still present in the field history; a fixture with `releasedDay: 0` or
  `releasedYearIndex: -1` fails `assertStateInvariants`; eligibility with
  insufficient cash is false/reasoned.
- Negative: the active cap counts only active records; a valid release at day
  1 year 0 passes.

## Method notes

- No source, test, catalog, configuration or `lat.md/` entry was modified
  during this audit.
- `prior/` and `probes/` do not exist for this entity and were left untouched.
- No runtime probe was performed; every finding here is source-verified.

---

## Implementation status (2026-12-31)

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| LW-01 | High | Implemented and verified | `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` (pro-rates `valueCents`, zeroes at quantity 0); `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (zero-quantity beneficial lot must carry zero value) | `tests/unit/v6-beneficial-insects.test.ts` BI-01 (three tests) — passed | Fully consumed lots stay in inventory at quantity 0 and value 0 instead of being removed. |
| LW-02 | Medium | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` — the lotId-omitted path now selects the first matching lot with `quantity >= 1`; an explicit lotId still refuses a depleted lot | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["LW-02 …"] — passed | None; restores the documented cash-only path after a lot is consumed. |
| LW-03 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#pestObservationAlerts` — adds a `release_beneficials` alert naming the compatible beneficial whenever one targets the profiled pest; the `spray_field` alert remains | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["LW-03 …"] — passed; `tests/unit/final-pest-pressure.test.ts`, `tests/unit/engine/pest-advisory-pressure.test.ts` — passed | Alerts are additive (two alerts for targeted pests); the spray alert stays first for compatibility. |
| LW-04 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` — credits the consumed lot's book value against the release band; `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` | `tests/unit/v6-beneficial-insects.test.ts` BI-01 "consuming one lot unit reduces quantity and valueCents proportionally" — passed | A lot-backed release charges only the band less the consumed lot's book value; a no-lot release still charges the full band. |
| LW-05 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#BeneficialResult`/`#releaseBeneficials` now return `effectiveDays` and `windowTruncated`; `src/farmbench/tools/registry/field-work.ts#release_beneficials` mirrors both | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["LW-05 …"] — passed | `windowTruncated`/`effectiveDays` are now published; cost is not pro-rated (the full band is still charged, with the truncation disclosed). |
| LW-06 | Low | Implemented and verified | `lat.md/precision-agronomy.md` "Beneficial insects" — names `cropRelevantBeneficialSuppression` → `fieldPestSuppression` → `fieldPestQuality` as the settlement path and `beneficialFieldFactor` as the advisory scouting read | `lat check` — the edited section has no reported errors; repo-wide pre-existing 262 errors are unrelated | Documentation-only. |
| LW-07 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#BeneficialResult`/`#releaseBeneficials` now return `marginalSuppression` (0 when an equivalent active release already supplies suppression); `src/farmbench/tools/registry/field-work.ts#release_beneficials` mirrors it | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["LW-07 …"] — passed | A same-beneficial overlapping release remains permitted (it extends the window) but now reports `marginalSuppression: 0`. |
| LW-08 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials` — `UNKNOWN_PRODUCT` returns `validBeneficialIds`; refusal payloads add `reason` and `enablingTool`; duplicate refusal adds `enablingTool` | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["LW-08 …"] — passed | Refusal payloads are larger; success payloads are unchanged apart from the LW-05/LW-07/LW-09 fields. |
| LW-09 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials` now computes `suppression` from `pestPressureComponents` + `pestProfileIdsForPressure`; `src/farmbench/engine/agronomy.ts` whole-field and zoned settlement now pass `pestProfileIdsForPressure(...)` instead of only the single settled profile | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["LW-09 …"] — passed; `tests/unit/v6-beneficial-insects.test.ts` BI-03 — passed | Settlement now credits any pressured compatible guild, not only the one profile `profileForCropState` picks. The stale BI-03 "settled guild only" contract test was updated to assert the intended all-pressured-guilds behavior. |
| LW-10 | Low | Implemented and verified | (a) `src/farmbench/engine/beneficials.ts#releaseBeneficials` appends to the full release history (`[...releases, release]`); (b) `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` bounds `releasedDay` to 1..365 and `releasedYearIndex` to an integer >= 0; (c) `src/farmbench/engine/beneficials.ts#beneficialFieldEligibility` accepts optional state and checks remaining cash after any lot credit; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` passes state | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["LW-10 …"] — passed; `tests/unit/biofixes-beneficials.test.ts` "retired releases stop consuming the six-release cap" — passed after updating the compaction expectation to 7 retained records | Expired releases are retained in `field.beneficials` (active cap still counts only active records); eligibility now reports `INSUFFICIENT_FUNDS` when cash is short. |
| Stage-6 gap | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#get_field_status` row now includes `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` | `tests/unit/entity-readiness/beneficials-lacewing.test.ts` ["get_field_status discloses active beneficial releases …"] — passed | `get_field_status` rows now include active beneficial releases. |

### Additional fixes found while cross-checking

- `tests/unit/midfixes-rest-beneficials.test.ts` was stale: it called `releaseBeneficials` on an unplanted starting field (`NO_ACTIVE_CROP`). Updated the fixture to plant soybean so the provenance view regression actually runs.
- `tests/unit/crossfixes-observation.test.ts` expected `daysRemaining: 30` for a release covering days 20..50 inclusive (`31` days). Updated to the source-true value `31`.
- `src/farmbench/engine/pests.ts#pestObservationAlerts` and `src/farmbench/engine/beneficials.ts` now share `BENEFICIAL_PROFILES` by import; the import is only read inside functions, so no module-initialization cycle.

No finding is blocked.
