# Findings and fixes — parasitic wasp release

Re-derived on 2026-12-28 from current source for
`prompts/plan-prompt/beneficial-03-parasitic-wasp.md`. Evidence classes:
`source-verified` and `committed-artifact` only; no runtime probe was run.

Severity is relative to this entity's end-to-end loop: Critical / High /
Medium / Low.

## Resolved items (re-verified in current source — NOT open)

- **BEN-03** — `MIN_SUPPRESSION` is exported from
  `src/farmbench/engine/beneficials.ts:63`.
- **BEN-07** — provenance is exposed: `beneficialProvenanceId` is returned by
  the handler (`field-work.ts:1935`), `activeBeneficialReleaseView`
  (`beneficials.ts:397`) and the observation catalogue (`observe.ts:498`),
  and is backed by register rows at `catalog/provisional.ts:919` /
  `catalog/source-register.ts:1492`.
- **BEN-09 / BEN-10** — the handler returns `releaseId` and `lotId`, and a
  same-day duplicate is refused with `DUPLICATE_RELEASE` before charging
  (`field-work.ts:1897-1910`).
- **Dead settlement path** — the live seam now runs
  `cropRelevantBeneficialSuppression` → `fieldPestSuppression` →
  `fieldPestQuality`; `beneficialFieldFactor` has one caller, the scouting
  read (`field-work.ts:799`).
- **Price basis** — the tool result states `priceBasis:'per_acre'` and reports
  the charged `acres` and `costCents`.
- **Per-acre band / lot path** — the `beneficial:parasitic_wasp` row now exists
  in `src/farmbench/catalog/data/products/bee_supply.json:96`, so the lot path
  is reachable; `lotId`/`lot_id` is admitted by the generated schema
  (`COMMON_TOOL_ARG_KEYS`).
- **Scouting publishes active releases** — `scout_field` returns
  `beneficialReleases` (`field-work.ts:1033`), and the observation publishes
  releases, cap and eligibility (`observe-alerts.ts:4353-4367`).

## Open findings

| ID | Severity | Finding | Fix (file / symbol) |
|---|---|---|---|
| PW-01 | Medium | Pest-threshold alerts only name `spray_field`; `release_beneficials` is never offered as the benign alternative when corn_rootworm pressure exceeds the threshold, so alert-following steers the agent to chemistry. | `src/farmbench/engine/pests.ts#pestObservationAlerts` (around `:815-820`): when the crop's pressured guild is covered by a published beneficial profile (`cropRelevantPestIds` + `BENEFICIAL_PROFILES`), add `enablingTools: ['spray_field','release_beneficials']` or a second alert, rather than hard-coding `spray_field`. |
| PW-02 | Medium | Eligibility and the handler are crop-guild gated but stage-blind. `beneficialFieldEligibility` (`beneficials.ts:324`) and `releaseBeneficials` accept and charge 2,600 ¢/ac after corn_rootworm's susceptible window; `profileForCropState` (`pests.ts:517`) and `pestProfileIdsForPressure` (`pests.ts:627`) later exclude the profile outside `susceptibleStages`, so the paid release has no settlement effect. | `src/farmbench/engine/beneficials.ts#beneficialFieldEligibility` and `#releaseBeneficials`: derive whether any target pest profile is susceptible at `field.cropStand.stage`; return `INCOMPATIBLE_BENEFICIAL` (or `STAGE_INELIGIBLE` in data with `enablingTool:'scout_field'` / a warning) when no target guild is susceptible today. |
| PW-03 | Medium | The 2,600 ¢/ac release is economically negative in source-derived arithmetic: the settlement channel places pest quality in the 0.15-sensitivity corn quality product and scales harvest yield by the 25-day window, capping the single-release yield benefit at ≈0.33% (~336 ¢/ac) against 2,600 ¢/ac. Even six releases (~1.89% = ~1,914 ¢/ac) lose ~13,686 ¢/ac. | Rebalance in `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES.parasitic_wasp` (cost or efficacy/persistence), the crop stress weight in `CROP_STRESS_WEIGHTS.corn` (`phenology.ts`), or the pest-quality-to-yield mapping so a high-pressure release can break even; alternatively publish a break-even advisory in `activeBeneficialReleaseView`/`beneficialFieldEligibility`. |
| PW-04 | Low | The per-acre band (2,600 ¢/ac) is charged against a catalog input lot priced 2,600 ¢ per `each` (`bee_supply.json:96`); buying the lot and then releasing pays both the lot and the per-acre band. | Align the unit of `beneficial:parasitic_wasp` in `src/farmbench/catalog/data/products/bee_supply.json` with the release band (per acre), or credit the consumed lot's value in `src/farmbench/engine/beneficials.ts#releaseBeneficials` so the release charge is not duplicated. |
| PW-05 | Low | `untilDay = Math.min(365, day + persistenceDays - 1)` clamps a late-season window, but the full price is charged and the handler result carries no truncation notice. | `src/farmbench/engine/beneficials.ts#releaseBeneficials`: compute `effectiveDays`; either pro-rate `costCents` or return `windowTruncated`/`effectiveDays`, and surface them in `field-work.ts#release_beneficials` data. |
| PW-06 | Low | A second release of the same beneficial on a later day inside the 25-day window is accepted and fully charged, but suppression uses only the strongest active release, so it adds no suppression (it only extends the window); eligibility does not warn. | Reject or clearly label an already-active same-beneficial release, or return `marginalSuppression: 0` with a note, in `src/farmbench/tools/registry/field-work.ts#release_beneficials` / `beneficials.ts#beneficialFieldEligibility`. |
| PW-07 | Low | `lat.md/precision-agronomy.md#Beneficial insects` states that `beneficialFieldFactor` "scales pest damage in `fieldPestQuality`". The code is correct; the doc is stale (it is now `beneficialFieldFactor` = scouting read, `fieldPestSuppression` = settlement read). | Update that lat.md line to name `fieldPestSuppression` / `cropRelevantBeneficialSuppression` as the settlement seam and `beneficialFieldFactor` as the advisory scouting read. |
| PW-08 | Low | `releaseBeneficials`'s doc comment says releases "expire on spray", but no spray-expiry code exists; the release array is also compacted to active records on each new release, losing expired history; the invariant does not bound `releasedDay` (1..365) or non-negative `releasedYearIndex`. | Correct the comment in `src/farmbench/engine/beneficials.ts#releaseBeneficials`; append to the full history (let views filter); add `releasedDay`/`releasedYearIndex` bounds in `src/farmbench/engine/state/invariants-extra.ts` (beneficial loop around `:537`). |
| PW-09 | Low | Refusal payloads are thin (`{fieldId,beneficialId}`), `UNKNOWN_PRODUCT` does not list valid ids, no refusal names an enabling/recovery tool, and the field-level same-day duplicate guard has no committed test (only the greenhouse path is tested). | `src/farmbench/tools/registry/field-work.ts#release_beneficials`: include `validBeneficialIds: Object.keys(BENEFICIAL_PROFILES)` on `UNKNOWN_PRODUCT`, a `reason` and `enablingTool` (`get_fields`/`scout_field`/`order_input`) on refusals; add a test to `tests/unit/biofixes-beneficials.test.ts`. |
| PW-10 | Low | The `suppression` field returned by the release handler is computed from the profile's `targetPestIds`, not from the field's pressured guilds, so it can report 0.6 when settlement is neutral because corn_rootworm pressure is zero. | In `src/farmbench/tools/registry/field-work.ts#release_beneficials`: reuse `pestProfileIdsForPressure` or label the field `advisoryEfficacyFactor` vs `settlementSuppression`. |

## Required regression scenarios (positive and negative per finding)

### PW-01 — threshold alert offers the release alternative
- Positive: on a corn field with scouted corn_rootworm pressure above the
  action threshold and no active release, the alert exposes
  `release_beneficials` (or an `enablingTools` array containing it).
- Negative: on a crop with no compatible published beneficial, the alert must
  not advertise `release_beneficials`.

### PW-02 — stage-aware eligibility
- Positive: `release_beneficials` on a corn stand in `flowering`/`grain_fill`
  is refused (or flagged `STAGE_INELIGIBLE`) before any ledger write, with an
  enabling hint to scout or wait for the next crop.
- Negative: the same call on an `emergence`/`vegetative` corn stand succeeds,
  charges 2,600 × acres and publishes suppression 0.6.

### PW-03 — economic viability
- Positive: with a high-pressure corn scenario, a single release's
  source-derived yield benefit exceeds 2,600 ¢/ac, or the published advisory
  clearly states the break-even pressure.
- Negative: the same scenario without pressure produces no positive
  recommendation from `profit-opportunities` for `release_beneficials`.

### PW-04 — no double charge for a consumed lot
- Positive: after `order_input` buys one `beneficial:parasitic_wasp` lot, a
  release on a 40-acre field charges one economic price (either the per-acre
  band alone or the band less the lot value); total cash outlay does not
  exceed the intended treatment cost.
- Negative: a release with no lot in inventory still charges `2600 × acres`
  and succeeds.

### PW-05 — truncated season window
- Positive: a release on day 350 returns `windowTruncated: true` and either
  `effectiveDays: 16` or a pro-rated cost below `2600 × acres`.
- Negative: a day-1 release returns `windowTruncated: false`, `effectiveDays:
  25` and `costCents === 2600 × acres`.

### PW-06 — duplicate active beneficial on a later day
- Positive: releasing `parasitic_wasp` again while an active release exists
  returns a specific refusal (or an explicit `marginalSuppression: 0` note) and
  does not silently charge for zero effect.
- Negative: releasing again the day after expiry succeeds, charges the band
  and raises suppression from 1 to 0.6.

### PW-07 — documentation accuracy
- Positive: the `lat.md/precision-agronomy.md` Beneficial insects section names
  `fieldPestSuppression`/`cropRelevantBeneficialSuppression` as the settlement
  path.
- Negative: naming only `beneficialFieldFactor` as the settlement path fails a
  doc-consistency check.

### PW-08 — release history and invariant bounds
- Positive: after a release expires and a new one is made, the earlier release
  id is still in the field's history (the active view contains only the new
  one), while `assertStateInvariants` rejects `releasedDay: 0` or
  `releasedYearIndex: -1`.
- Negative: a valid release at day 1, year 0 passes; the cap still counts only
  active releases.

### PW-09 — actionable refusals
- Positive: `release_beneficials` with `beneficialId: 'nope'` returns
  `UNKNOWN_PRODUCT`, the valid id list and a named enabling tool.
- Negative: a valid call under the cap does not include refusal-only fields.

### PW-10 — settlement-accurate suppression readout
- Positive: a release on a corn field with zero corn_rootworm pressure returns
  a settlement-accurate suppression of 1, or clearly labels the efficacy value
  as advisory.
- Negative: a release on a corn field with active corn_rootworm pressure
  returns suppression 0.6.

## Method notes

- No source, test, catalog, config or `lat.md/` file was modified during this
  audit.
- `prior/` and `probes/` directories do not exist for this entity and were not
  touched.
- No `bun test`, full check chain, or dispatcher probe was run; all findings
  are source-verified.

## Implementation status

Implemented and regression-verified on 2026-12-31. Every finding below ends in
**Implemented and verified**; no finding is blocked. Parts of the shared
beneficial-release seam (PW-01, PW-04..PW-10) were already fixed in the tree by
the sibling beneficial-entity remediations and are re-verified here against
this entity; PW-02 and PW-03 were implemented in this pass.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| PW-01 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#pestObservationAlerts` emits a `release_beneficials` threshold alert naming compatible beneficial ids | `tests/unit/entity-readiness/beneficials-parasitic-wasp.test.ts` PW-01 (corn rootworm alert names `parasitic_wasp`; potato blight offers no beneficial) | Alerts are additive; the `spray_field` alert stays |
| PW-02 | Medium | Implemented and verified | `src/farmbench/engine/beneficials.ts#beneficialStillSusceptible`; stage gate in `#releaseBeneficials` and `#beneficialFieldEligibility` (reason `STAGE_INELIGIBLE`, enabling tool `scout_field`); `src/farmbench/tools/tool-codes.ts` registers `STAGE_INELIGIBLE` as a known domain rejection; `src/farmbench/tools/registry/field-work.ts#release_beneficials` refusal mapping | PW-02 test: corn `flowering` refused `STAGE_INELIGIBLE` with cash unchanged; corn `emergence` succeeds, charges `2600 × acres`, publishes `suppression: 0.6`; `isDomainRejectionCode('STAGE_INELIGIBLE')` true. Probe `/tmp/probe-parasitic-wasp.ts`: emergence `OK` (cost 104000, suppression 0.6), flowering `STAGE_INELIGIBLE` | A release is refused once the crop has passed every target pest `susceptibleStages`; a stage before the window (e.g. `planted`) is still allowed since the window opens later |
| PW-03 | Medium | Implemented and verified | `src/farmbench/engine/beneficials.ts#beneficialEconomicsAdvisory` publishes cost, ceiling yield benefit, break-even yield gain and break-even pressure (basis `advisory-projection`); exposed on `#beneficialFieldEligibility`, `#activeBeneficialReleaseView` and the `release_beneficials` success payload in `src/farmbench/tools/registry/field-work.ts` | PW-03 test: advisory is `breakEven: false`, `breakEvenPressure > 1`, `maxYieldBenefitCentsPerAcre < 2600`, note cites the break-even pressure; published on release result and eligibility; no economics for a non-target crop | The 2,600 ¢/ac identity band is unchanged; the negative payback is now disclosed instead of hidden |
| PW-04 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` + `consumeBeneficialLot`: consumed lot book value credited against the per-acre band; `beneficialCashNeededCents` mirrors it | PW-04 test: lot-backed release charges `band − 2600`; no-lot release still charges the band | A lot-backed release charges only the band less the consumed lot value |
| PW-05 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#BeneficialResult` (`effectiveDays`, `windowTruncated`); handler success payload forwards both | PW-05 test: day 350 → `effectiveDays: 16`, `windowTruncated: true`; day 1 → 25 days, full band cost | Truncation is disclosed; full band is still charged |
| PW-06 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#BeneficialResult` (`marginalSuppression`); handler payload forwards it | PW-06 test: first release `0.4`, overlapping same-beneficial release `0`, post-expiry release `0.4` | An overlapping release is allowed (it extends the window) but reports zero marginal suppression |
| PW-07 | Low | Implemented and verified | `lat.md/precision-agronomy.md#Beneficial insects` names `cropRelevantBeneficialSuppression` → `fieldPestSuppression` as settlement and `beneficialFieldFactor` as advisory | PW-07 test reads the section and asserts the stale sentence is gone | Documentation-only |
| PW-08 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts#releaseBeneficials` appends to full history (no compaction); stale comment corrected; `src/farmbench/engine/state/invariants-extra.ts` bounds `releasedDay`/`releasedYearIndex`; target ids validated | PW-08 test: 7 records retained, active view shows the new one; `releasedDay: 0` / `releasedYearIndex: -1` throw | Expired releases stay in history (cap still counts active only) |
| PW-09 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials`: `UNKNOWN_PRODUCT` returns `validBeneficialIds` + `enablingTool`; refusals carry `reason` + `enablingTool`; same-day duplicate guard has a committed field test | PW-09 test: unknown id lists ids; no-crop refusal names `plant_field`; success omits refusal-only fields; duplicate field release refuses `DUPLICATE_RELEASE` without charging | Refusal payloads are larger; success payload unchanged except new disclosure fields |
| PW-10 | Low | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#release_beneficials`: `suppression` computed from `pestPressureComponents` + `pestProfileIdsForPressure` + `cropRelevantBeneficialSuppression` | PW-10 test: susceptible corn with pressure reports `0.6`; no pressured guild returns factor `1` | Suppression readout follows pressured guilds instead of the static profile |

### New/changed files in this pass

- `src/farmbench/engine/beneficials.ts` — `beneficialStillSusceptible`, stage
  gate in `releaseBeneficials` / `beneficialFieldEligibility`,
  `beneficialEconomicsAdvisory`, economics on eligibility and active view.
- `src/farmbench/tools/tool-codes.ts` — `STAGE_INELIGIBLE` registered in
  `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES`.
- `src/farmbench/tools/registry/field-work.ts` — economics on the release
  success payload, refusal mapping for `STAGE_INELIGIBLE`.
- `tests/unit/entity-readiness/beneficials-parasitic-wasp.test.ts` — new
  regression suite for PW-01..PW-10 (20 tests).
- `tests/unit/entity-readiness/beneficials-lady-beetle.test.ts` (L-06) and
  `tests/unit/entity-readiness/beneficials-lacewing.test.ts` (LW-09): the
  out-of-window-stage case was updated from "accepted with suppression 1" to
  the new `STAGE_INELIGIBLE` refusal contract.

### Golden / reference artifacts

No golden hash, reference-year snapshot or API manifest was regenerated. The
new `economics` field on the release result/eligibility/active view is additive
and no golden/reference artifact in the tree pins those payloads; comparability
is unaffected. `docs/reference/tools/*.json` are pre-existing modified files
from other work and were not touched here.

### Pre-existing unrelated failure observed

`tests/unit/crossfixes-codes-schema.test.ts` "every literal code emitted by
tools stays on the registered seam" fails on codes emitted by other waves
(`NUTRITION_SHARE`, `TRACK_CONDITION`, `LOT_BLOCKED`, ...). `STAGE_INELIGIBLE`
is registered as a known domain rejection, so this failure is unrelated to the
parasitic-wasp findings and was left untouched.
