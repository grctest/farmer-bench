# Findings and fixes — lady beetle release

Re-derived on 2026-12-28 from current source. Evidence class:
`source-verified` (no runtime probe authorized). Severity is relative to this
entity's end-to-end loop.

## Resolved items (re-verified in current source; NOT open)

- **BEN-03** — `MIN_SUPPRESSION` is now exported
  (`src/farmbench/engine/beneficials.ts:63`).
- **BEN-07** — provenance is exposed: `beneficialProvenanceId` is returned in
  the release result (`field-work.ts:1935`), the observation catalogue
  (`observe.ts:490`) and `activeBeneficialReleaseView`.
- **BEN-09 / BEN-10** — `releaseId` is returned, `lotId` is returned, and a
  same-day duplicate release is refused before charging
  (`field-work.ts:1897-1910`).
- **Dead settlement path** — the live seam now runs through
  `cropRelevantBeneficialSuppression` → `fieldPestSuppression` →
  `fieldPestQuality`; `beneficialFieldFactor` is only the scouting read.
- **B-F1 price basis** — the tool result states `priceBasis: 'per_acre'` and
  reports the charged `acres`.

## Open findings

| ID | Severity | Finding | Fix (file / symbol) |
|---|---|---|---|
| M-01 | Medium | Pressure/treatment alerts only name `spray_field`; `release_beneficials` is never offered as an alternative enabling tool when aphid pressure is high, so alert-following steers the agent to chemistry. | `src/farmbench/engine/pests.ts#pestObservationAlerts` (and the alert builder around lines 819, 1371–1404): when a crop has a pressured guild matched by a published benign profile with `cropRelevantPestIds`, add `enablingTools: ['spray_field','release_beneficials']` (or an additional alert) rather than hard-coding `spray_field`. |
| L-01 | Low | `untilDay = Math.min(365, day + persistenceDays - 1)` clamps a late-season window, but the full per-acre price is charged and the release response does not report the truncation. | `src/farmbench/engine/beneficials.ts#releaseBeneficials`: compute `effectiveDays = Math.min(persistenceDays, 365 - day + 1)`; either pro-rate `costCents` or add `windowTruncated` / `effectiveDays` to `BeneficialResult` and the handler payload in `field-work.ts#release_beneficials`. |
| L-02 | Low | The per-acre band (`1,800¢ × acres`) is charged against a catalog input lot priced `1,800¢` per `each`; buying the lot and then releasing pays both the lot and the per-acre band. | Align the unit of `beneficial:lady_beetle` in `src/farmbench/catalog/data/products/bee_supply.json` with the release band (per_acre) or credit the consumed lot's value in `beneficials.ts#releaseBeneficials` so the release charge is not duplicated. |
| L-03 | Low | A second release of the same beneficial on a later day inside the 30-day window is allowed and fully charged, but `beneficialSuppression` takes the strongest active release, so it adds no suppression (it only extends the window). | `src/farmbench/tools/registry/field-work.ts#release_beneficials` (or `beneficials.ts#releaseBeneficials`): reject or clearly label an already-active beneficial, or return `marginalSuppression: 0` with a note. |
| L-04 | Low | `lat.md/precision-agronomy.md#Beneficial insects` still states that `beneficialFieldFactor` "scales pest damage in `fieldPestQuality`", which is stale documentation. | Update that lat.md line to name `fieldPestSuppression`/`cropRelevantBeneficialSuppression` as the settlement path and keep `beneficialFieldFactor` as the advisory read (`beneficials.ts#beneficialFieldFactor`). |
| L-05 | Low | Failure payloads from `release_beneficials` are thin (`{ fieldId, beneficialId }`), `UNKNOWN_PRODUCT` does not list valid ids, and no error names a recovery tool. | `src/farmbench/tools/registry/field-work.ts#release_beneficials`: include `reason` and `validBeneficialIds: Object.keys(BENEFICIAL_PROFILES)` on `UNKNOWN_PRODUCT`, and an `enablingTool` (e.g. `get_observation` / `order_input`) on refusals. |
| L-06 | Low | The `suppression` field returned by the release handler is computed from the profile's target ids, not from the field's pressured guilds, so it can report `0.65` when settlement is effectively neutral because pest pressure is zero. | `src/farmbench/tools/registry/field-work.ts#release_beneficials`: reuse `pestProfileIdsForPressure` or label the field `advisoryEfficacyFactor` vs `settlementSuppression`. |
| L-07 | Low | `field.beneficials` is compacted to active records on each new release, losing expired history; the record also does not persist `targetPestIds`; and `releaseBeneficials`'s doc comment says releases "expire on spray" although no spray expiry is implemented. | `src/farmbench/engine/beneficials.ts#releaseBeneficials`: append to the full `releases` array (let the view filter by window), persist `targetPestIds` on `BeneficialRelease` if provenance is desired, and correct the comment. |
| L-08 | Low | Beneficial-release invariants check `untilDay` and the active cap but not `releasedDay` in 1..365 or non-negative `releasedYearIndex`. | `src/farmbench/engine/state/invariants-extra.ts` (beneficial loop around line 537): add bounds for `releasedDay` (1..365) and `releasedYearIndex` (>= 0). |

## Required regression scenarios per finding

### M-01 — pressure alert offers the release alternative

- Positive: on a soybean field with active `soybean_aphid` pressure above the
  action threshold and no active release, the alert carries
  `release_beneficials` (or `enablingTools` containing it).
- Negative: on a corn field with `corn_rootworm` pressure and no compatible
  published beneficial, the alert must not advertise `release_beneficials`.

### L-01 — truncated season window

- Positive: a `lady_beetle` release on day 350 returns `windowTruncated: true`
  and either `effectiveDays: 16` or a pro-rated `costCents` less than
  `1800 × acres`.
- Negative: a day-1 release returns `windowTruncated: false`, `effectiveDays:
  30` and `costCents === 1800 × acres`.

### L-02 — no double charge for a consumed input lot

- Positive: after `order_input` buys 1 `beneficial:lady_beetle` lot, a
  subsequent release of a 40-acre field charges one economic price (either the
  per-acre band alone or the band less the lot's value); total cash outlay does
  not exceed the intended treatment cost.
- Negative: a release with no lot in inventory still charges `1800 × acres`
  and succeeds.

### L-03 — duplicate active beneficial on a second day

- Positive: releasing `lady_beetle` again while an active `lady_beetle`
  release exists returns a specific refusal (or an explicit
  `marginalSuppression: 0` note) and does not silently charge for zero effect.
- Negative: releasing again the day after expiry succeeds, charges the band
  and raises suppression from 1 to 0.65.

### L-04 — documentation accuracy

- Positive: the lat.md Beneficial insects section names
  `fieldPestSuppression`/`cropRelevantBeneficialSuppression` as the settlement
  path.
- Negative: the same section still names `beneficialFieldFactor` as the
  settlement path (fails a doc-consistency check).

### L-05 — actionable refusals

- Positive: `release_beneficials` with `beneficialId: 'nope'` returns
  `UNKNOWN_PRODUCT` plus the valid id list, and the refusal's data names an
  enabling recovery tool.
- Negative: a valid call under the cap does not include the refusal-only
  fields in its data.

### L-06 — settlement-accurate suppression readout

- Positive: a release on a soybean field with zero insect pressure returns
  `settlementSuppression: 1` (or an explicit `advisoryEfficacyFactor: 0.65`
  that is labelled advisory).
- Negative: a release on a soybean field with active aphid pressure returns
  settlement suppression `0.65`.

### L-07 — release history and target persistence

- Positive: after a release expires and a new release is made, the earlier
  release id is still present in the field's history (and the active view
  contains only the new one).
- Negative: the cap must still count only the active release.

### L-08 — invariant bounds

- Positive: a fixture with `releasedDay: 0` or `releasedYearIndex: -1` fails
  `assertStateInvariants`.
- Negative: a valid release at day 1 year 0 passes.

## Method notes

- No source file, test, catalog, config or `lat.md/` entry was modified during
  this audit.
- `prior/` and `probes/` do not exist for this entity and were left untouched.
- No runtime probe was performed; every finding here is source-verified.

## Implementation status

Implemented and regression-verified 2026-12-31. Each finding below ends in
**Implemented and verified**; no finding is blocked.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| M-01 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#pestObservationAlerts`: emits a threshold alert with `enablingTool: 'release_beneficials'` naming compatible beneficial ids when the pressured guild has a published beneficial profile | `tests/unit/entity-readiness/beneficials-lady-beetle.test.ts` — "M-01 aphid alert offers the release alternative" (positive soybean_aphid + negative potato_late_blight); `tests/unit/entity-readiness/beneficials-lacewing.test.ts` LW-03 |
| L-01 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (`effectiveDays`, `windowTruncated`, `isBeneficialWindowTruncated`); `src/farmbench/tools/registry/field-work.ts#release_beneficials` payload forwards `effectiveDays`/`windowTruncated` | `beneficials-lady-beetle.test.ts` L-01 (day 350 → `effectiveDays: 16`, `windowTruncated: true`; day 1 → 30 days, full band cost) |
| L-02 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` + `consumeBeneficialLot`: consumed lot's book value is credited against the per-acre band (`cashChargeCents = costCents - inventoryCreditCents`); `beneficialCashNeededCents` mirrors it for eligibility. Intentional change: cash charge is `band - lot book value`, ledger balanced by an `inventory` credit. | `beneficials-lady-beetle.test.ts` L-02 (lot offsets cash charge; no-lot path still charges full band); `biofixes-beneficials.test.ts` lot-consumption test |
| L-03 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#BeneficialResult` (`marginalSuppression`); handler payload forwards it | `beneficials-lady-beetle.test.ts` L-03 (overlapping release `marginalSuppression: 0`; post-expiry release restores `0.35` suppression factor drop) |
| L-04 | Low | Implemented and verified | `lat.md/precision-agronomy.md#Beneficial insects`: settlement path names `cropRelevantBeneficialSuppression` → `fieldPestSuppression`; `beneficialFieldFactor` documented as advisory scouting read | `beneficials-lady-beetle.test.ts` L-04 doc-consistency assertion |
| L-05 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials`: `UNKNOWN_PRODUCT` returns `validBeneficialIds` + `enablingTool`; refusals return `reason` + `beneficialRefusalEnablingTool(code)` | `beneficials-lady-beetle.test.ts` L-05 (unknown id lists ids; no-crop refusal names `plant_field`; success payload omits refusal-only fields) |
| L-06 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials`: `suppression` derives from `pestProfileIdsForPressure` + `cropRelevantBeneficialSuppression` for the current stand/weather | `beneficials-lady-beetle.test.ts` L-06 (`grain_fill` → 1; susceptible `vegetative` → 0.65) |
| L-07 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` appends to full history (no compaction) and persists `targetPestIds`; stale "expire on spray" comment corrected; `src/farmbench/engine/state/field-state.ts#BeneficialRelease` carries optional `targetPestIds`; `activeBeneficialReleaseView` reads it; `invariants-extra.ts` validates it | `beneficials-lady-beetle.test.ts` L-07 (7 records kept, active view has only new release and its target; invalid target rejected) |
| L-08 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts` beneficial loop bounds `releasedDay` 1..365 and `releasedYearIndex >= 0` (and `targetPestIds` validity) | `beneficials-lady-beetle.test.ts` L-07 invariant test (day 0 and year -1 throw; valid passes) |

### Additional correctness work in the same scope

- `src/farmbench/engine/state/field-state.ts#BeneficialRelease` gained an
  optional `targetPestIds` provenance field (L-07), validated by
  `assertCropAnimalCareState`; historical records without the field still fall
  back to the static profile.
- No guards, invariants, schemas or thresholds were weakened.

### Golden / reference artifacts

No golden hash, reference-year snapshot or API manifest was regenerated. The
new optional `targetPestIds` field only appears on beneficial release records;
no golden/reference run in the tree creates beneficial releases, so no
artifact comparability is affected.


