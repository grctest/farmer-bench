# Findings and fixes — predatory mite release

Re-derived on 2026-12-28 from the current tree. Evidence class:
`source-verified` (no runtime probe authorized; no test run). Severity is
relative to the `predatory_mite` end-to-end loop.

## Resolved items (re-verified in current source; NOT open)

- **BEN-03** — `MIN_SUPPRESSION` is exported (`src/farmbench/engine/beneficials.ts:63`).
- **BEN-07** — provenance is exposed: `beneficialProvenanceId` is returned by
  the release handler (`field-work.ts:1935`), the observation catalogue
  (`observe.ts:490`) and `activeBeneficialReleaseView`.
- **BEN-09 / BEN-10** — `releaseId` and `lotId` are returned, and a same-day
  duplicate is refused before charging (`field-work.ts:1897-1910`).
- **Dead settlement path** — `beneficialSuppression` reaches settlement via
  `cropRelevantBeneficialSuppression` → `fieldPestSuppression` →
  `fieldPestQuality`; `beneficialFieldFactor` is only the scouting read.
- **`lotId`/`lot_id` schema gap** — forwarded as `options` and admitted by the
  generated schema (`COMMON_TOOL_ARG_KEYS`, `TOOL_ARG_ALIASES`).
- **Suppression floor** — `Math.max(MIN_SUPPRESSION, 1 - efficacy)` is present.

## Open findings

| ID | Severity | Finding | Fix (file / symbol) |
|---|---|---|---|
| P-01 | High | `consumeBeneficialLot` decrements `quantity` but leaves `valueCents` unchanged. `scoring.ts#collectRawSums` sums `lot.valueCents`, so after a release the inventory still carries the full value of the consumed lot (and keeps it at `quantity: 0`). An agent that buys a `beneficial:predatory_mite` lot and consumes it recovers the lot value through scored NAV, i.e. a NAV money-mint / state corruption. `invariants-extra.ts:2620-2626` only checks `quantity >= 0`. | `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` (221-230): compute `perUnit = lot.quantity > 0 ? Math.round(lot.valueCents / lot.quantity) : 0`; write `quantity = Math.max(0, lot.quantity - 1)` and `valueCents = nextQty === 0 ? 0 : Math.max(0, lot.valueCents - perUnit)`. Add a consistency invariant in `invariants-extra.ts#assertHistoryAndGradedLots` that a zero-quantity lot has `valueCents === 0`. |
| P-02 | Low | Prompt and `SOURCE_REGISTER` call the target `gray_leaf_spot` on corn. Current profile targets `two_spotted_spider_mite` on soybean; `beneficialTargetsCrop('predatory_mite','corn')` is false. | `src/farmbench/catalog/source-register.ts:1515`: change `applicableRange` to `two-spotted spider mite releases on soybean, central Iowa`; add a catalog-consistency test that every `BENEFICIAL_PROFILES` target resolves to an insect profile whose `cropIds` match the declared range (and that the prompt text is generated from the profile, not the register). |
| P-03 | Low | `lat.md/precision-agronomy.md#Beneficial insects` says only `beneficialFieldFactor` "scales pest damage in `fieldPestQuality`" and never names the live settlement seam. | `lat.md/precision-agronomy.md` Beneficial insects: add that settlement uses `beneficials.ts#beneficialSuppression` via `#cropRelevantBeneficialSuppression` → `agronomy.ts#fieldPestSuppression` → `fieldPestQuality`, while `beneficials.ts#beneficialFieldFactor` is the scouting/release read. |
| P-04 | Low | The per-acre release band (`2,000¢ × acres`) is charged in addition to consuming a catalog lot priced `2,000¢` per `each` (`bee_supply.json:111`). One `each` lot covers a whole field release, so the agent pays both the order price and the full per-acre band. | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (155-175): when a matching lot is consumed, credit the lot's per-unit value against `costCents` (floored at 0) or scale lot units to acres; alternatively change `beneficial:predatory_mite.base_price.unit` to `acre` and order quantity to field acres. Document the unit in the tool description. |
| P-05 | Low | The year-boundary clamp `untilDay = min(365, day + 27)` silently shortens a late release; the success payload omits `untilDay`, `effectiveDays` and `windowTruncated`. | `src/farmbench/tools/registry/field-work.ts#release_beneficials` (1924-1945): return `untilDay`, `effectiveDays`, `windowTruncated` from `isBeneficialWindowTruncated`; optionally pro-rate `costCents` or refuse a release whose effective window is <= 0. |
| P-06 | Low | The `suppression` field in the release result is computed from `BENEFICIAL_PROFILES[beneficialId].targetPestIds`, not from the field's pressured guilds, so it reports `0.75` even on a field where settlement would be neutral (`activePestIds` empty). | `src/farmbench/tools/registry/field-work.ts#release_beneficials` (1939): reuse `pestProfileIdsForPressure(...)` for the active-pest ids or label the field `advisoryEfficacyFactor` and publish a separate `settlementSuppression`. |
| P-07 | Medium | `pests.ts#pestObservationAlerts` raises a pest-threshold alert with hard-coded `enablingTool: 'spray_field'` (line 819) and never offers `release_beneficials`, so alert-following steers the agent to chemistry even when a compatible beneficial exists. The alert also ignores active releases when computing pressure. | `src/farmbench/engine/pests.ts#pestObservationAlerts` (749-830): when the crop has a pressured guild matched by a published beneficial (`cropRelevantPestIds(cropId)` ∩ a profile's `targetPestIds`), add `enablingTools: ['spray_field', 'release_beneficials']` (or a sibling biological alert) and discount / mention active beneficial suppression. |
| P-08 | Low | Refusal payloads are thin: `{ fieldId, beneficialId }` only; no valid-id list and no enabling tool. | `src/farmbench/tools/registry/field-work.ts#release_beneficials` (1889-1948): on `UNKNOWN_PRODUCT` include `validBeneficialIds: Object.keys(BENEFICIAL_PROFILES)`; on `INCOMPATIBLE_BENEFICIAL` include `targetPestIds`; on `INSUFFICIENT_FUNDS` / `INSUFFICIENT_INVENTORY` / `RECORD_CAP_EXCEEDED` include an `enablingTool` (`sell_spot`/`order_input`/`advance_one_day`). |
| P-09 | Low | A new release writes `beneficials: [...active, release]`, permanently dropping expired records for that field. | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (201): append to the full `field.beneficials` array (`[...releases, release]`) and let `activeBeneficialReleaseView` / the cap predicate filter by window. |
| P-10 | Low | `assertCropAnimalCareState` bounds `untilDay` and active count but does not bound `releasedDay` to 1..365 or require `releasedYearIndex >= 0`. | `src/farmbench/engine/state/invariants-extra.ts` (beneficial loop 537-565): add `releasedDay >= 1 && releasedDay <= 365` and `Number.isSafeInteger(releasedYearIndex) && releasedYearIndex >= 0`. |

## Required regression scenarios

### P-01 — no stale inventory value after a beneficial lot is consumed

- Positive: a 2-unit `beneficial:predatory_mite` lot (`valueCents: 4000`)
  releases once → field has one release, lot is `quantity: 1`,
  `valueCents: 2000`; `get_nav_breakdown` inventory drops by 2,000¢.
- Negative: consuming the last unit leaves `quantity: 0, valueCents: 0` (not
  `valueCents: 2000`); a release refused for `INSUFFICIENT_FUNDS` leaves both
  `quantity` and `valueCents` unchanged.

### P-02 — target metadata matches the profile

- Positive: `SOURCE_REGISTER`'s `beneficial-predatory-mite-release-band` row
  names two-spotted spider mite / soybean and its target matches
  `BENEFICIAL_PROFILES.predatory_mite.targetPestIds`.
- Negative: a test asserting the row does not mention `gray_leaf_spot` or corn
  passes; a `predatory_mite` release on corn is still `INCOMPATIBLE_BENEFICIAL`.

### P-03 — documentation names the settlement seam

- Positive: the lat.md Beneficial insects section names
  `fieldPestSuppression`/`cropRelevantBeneficialSuppression` as the settlement
  path and `beneficialFieldFactor` as the scouting read.
- Negative: the same section no longer claims `beneficialFieldFactor` is the
  only scaling path (would fail a doc-consistency check).

### P-04 — one economic price at the lot path

- Positive: after `order_input` buys 1 `beneficial:predatory_mite` lot, a
  40-acre release charges either the per-acre band alone (having credited the
  lot) or a total cash outlay that never exceeds the intended release cost.
- Negative: a release with no lot in inventory still charges
  `2000 × acres` and succeeds.

### P-05 — truncated window is reported

- Positive: a day-350 release returns `untilDay: 365`, `windowTruncated: true`,
  `effectiveDays: 16`.
- Negative: a day-1 release returns `untilDay: 27`, `windowTruncated: false`,
  `effectiveDays: 28`.

### P-06 — settlement-accurate suppression readout

- Positive: a release on a soybean field with zero scouted insect pressure
  returns `settlementSuppression: 1` (or an explicitly advisory
  `advisoryEfficacyFactor: 0.75`).
- Negative: a release on a soybean field with active
  `two_spotted_spider_mite` pressure returns suppression `0.75`.

### P-07 — threshold alert offers the biological alternative

- Positive: on a soybean field with `two_spotted_spider_mite` pressure above
  threshold and no active release, the alert carries `release_beneficials` (or
  `enablingTools` containing it).
- Negative: on a corn field with `gray_leaf_spot` pressure (no beneficial
  targets it), the alert must not advertise `release_beneficials`.

### P-08 — actionable refusals

- Positive: `release_beneficials` with `beneficialId: 'nope'` returns
  `UNKNOWN_PRODUCT` plus the valid id list, and a refusal's data names an
  enabling recovery tool.
- Negative: a valid call under the cap does not include refusal-only fields.

### P-09 — expired release history is retained

- Positive: after a release expires and a new one is issued, the old release id
  is still present in `field.beneficials`; the active view and cap count only
  the new release.
- Negative: the six-release cap still refuses the seventh active release.

### P-10 — invariant bounds

- Positive: a fixture with `releasedDay: 0` or `releasedYearIndex: -1` fails
  `assertStateInvariants`.
- Negative: a valid release at day 1 / year 0 passes.

## Method notes

- No source, test, catalog, config or `lat.md/` file was modified.
- `prior/` and `probes/` do not exist for this entity and were left untouched.
- No runtime probe was performed; every finding is source-verified.

## Implementation status

Implemented and verified on 2026-12-31 against current source.

| ID | Severity | Status | Files / symbols | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| P-01 | High | Implemented and verified | `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` (proportional `valueCents` write-down, zero at zero units); `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (zero-quantity lot must carry zero value) | `tests/unit/entity-readiness/beneficials-predatory-mite.test.ts` — P-01 cases (2-unit lot 4,000¢ → 1 unit 2,000¢ → 0 units 0¢; stale 0/2,000 lot throws; refused release leaves both unchanged) | Consumed lots write down book value; scored inventory NAV no longer retains consumed lot value. |
| P-02 | Low | Implemented and verified | `src/farmbench/catalog/source-register.ts` `beneficial-predatory-mite-release-band.applicableRange` now "two-spotted spider mite releases on soybean, central Iowa" | `beneficials-predatory-mite.test.ts` — P-02 cases (register names mite/soybean, not corn/gray leaf spot; every target resolves to a host crop pest; corn release still `INCOMPATIBLE_BENEFICIAL`) | Ownership metadata corrected; tool gate unchanged. |
| P-03 | Low | Implemented and verified | `lat.md/precision-agronomy.md#Beneficial insects` names `cropRelevantBeneficialSuppression` → `fieldPestSuppression` → `fieldPestQuality` and labels `beneficialFieldFactor` advisory | `beneficials-predatory-mite.test.ts` — P-03 doc check | Documentation only. |
| P-04 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` credits consumed lot book value (`cashChargeCents = max(0, costCents - consumed.bookValueCents)`) and posts an inventory credit | `beneficials-predatory-mite.test.ts` — P-04 case (40-acre band 80,000¢; 2,000¢ lot purchase + 78,000¢ cash = 80,000¢ total outlay; no-lot release still charges 80,000¢) | Total outlay equals the per-acre band once a pre-bought lot is credited; no double payment. |
| P-05 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#BeneficialResult` / `releaseBeneficials` now return `untilDay`; `src/farmbench/tools/registry/field-work.ts#release_beneficials` returns `untilDay`, `effectiveDays`, `windowTruncated` | `beneficials-predatory-mite.test.ts` — P-05 cases (day 350 → `untilDay: 365`, `windowTruncated: true`, `effectiveDays: 16`; day 1 → `untilDay: 28`, false, 28) | Payload reports the actual clipped window. |
| P-06 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials` computes `suppression` from `pestProfileIdsForPressure` pressured guilds through `cropRelevantBeneficialSuppression` | `beneficials-predatory-mite.test.ts` — P-06 cases (soybean release returns 0.75; empty active-guild set returns 1; unreleased sibling field returns 1) | Release result now publishes settlement suppression, not raw profile efficacy on unpressed guilds. |
| P-07 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#pestObservationAlerts` emits a sibling biological alert with `enablingTool: 'release_beneficials'` for published beneficials targeting the alerting profile, and suppresses the alert when an active release already covers that target | `beneficials-predatory-mite.test.ts` — P-07 cases (pressured soybean advertises `release_beneficials`; active lady-beetle release removes the redundant alert; corn alerts name no `predatory_mite`) | Threshold alerts now offer the biological alternative; active coverage removes duplicate advice. |
| P-08 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials` refusal payloads: `validBeneficialIds`, `targetPestIds` (incompatible), `reason`, `enablingTool` | `beneficials-predatory-mite.test.ts` — P-08 cases (unknown product lists valid ids + `get_observation`; `NO_ACTIVE_CROP` names reason + `plant_field`; OK data has no refusal fields) | Refusal payloads are actionable. |
| P-09 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` appends to full `field.beneficials` history | `beneficials-predatory-mite.test.ts` — P-09 case (6 expired + 1 new = 7 retained; active view shows only the new one) | Expired release audit history is retained. |
| P-10 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` bounds `releasedDay` 1..365, `releasedYearIndex >= 0`, `untilDay` window, and validates `targetPestIds` | `beneficials-predatory-mite.test.ts` — P-10 case (day 0/366 and year -1 throw; day 1/year 0 pass; inclusive expiry at day 28) | Malformed release records fail tick invariants. |

## Verification commands (2026-12-31)

- `bun test tests/unit/entity-readiness/beneficials-predatory-mite.test.ts` — 19 pass, 0 fail.
- `bun test tests/unit/biofixes-beneficials.test.ts tests/beneficial-release.test.ts` — 20 pass, 0 fail.
- `bun test tests/unit/engine/beneficial-window.test.ts tests/unit/engine/beneficial-expiry-alert.test.ts` — 7 pass, 0 fail.
- `bunx biome check` on touched files — no errors (only pre-existing style warnings).
- Scoped `tsc --noEmit` on touched files — see verification.md.
