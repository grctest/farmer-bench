# Findings and fixes — water-right acquisition and feasibility

Re-derived on 2026-12-29 from the current tree. Evidence class: **source-verified**
only; no fixed-seed dispatcher run was performed. Prior WRA IDs are preserved.

Ranking: Critical (core-loop blocker / state corruption / money mint) · High (dead
capability, materially misleading, exploitable, major compliance gap) · Medium (partial
mechanic, hidden state, material agent friction) · Low (localized schema/doc/helper drift).

---

## WRA-01 — Expiry and acres missing from the summary readouts (Low; partially closed)

- **Evidence:** `tools/registry/water.ts` `get_water_status` builds `rights[]` as
  `{ rightId, remainingLitres }` only; `buy_water_right` response omits
  `expiresYearIndex` and right `acres`. Expiry *is* present in
  `observe-alerts.ts#fieldDecisionProjection` (`waterService.expiresYearIndex`) and in
  raw `data.water.rights[].expiresYearIndex`/`acres`, so this is no longer "hidden".
- **Impact:** an agent reading only the narrow summary rows can miss an imminent lapse;
  no proactive expiry alert exists.
- **Fix:** in `src/farmbench/tools/registry/water.ts`
  `get_water_status` rights mapping add `acres` and `expiresYearIndex` (and
  `annualLimitMl`/`usedMl`); in `buy_water_right` return add
  `expiresYearIndex: acquired.right.expiresYearIndex` and `acres: acquired.right.acres`.
  Optionally add an expiry alert in `observe-alerts.ts` when
  `expiresYearIndex − clock.yearIndex ≤ 1`, `enablingTool: buy_water_right`.
- **Positive regression:** buy a 1-year right on field F, call `get_water_status`; expect
  `rights[0].expiresYearIndex === clock.yearIndex + 1` and `acres === field.acres`, and
  an expiry alert in the year before lapse.
- **Negative regression:** a field with no right reports `expiresYearIndex` absent/null
  and no expiry alert.

## WRA-02 — Re-purchase resetting annual usage (closed)

Current `water-rights.ts#acquireWaterRight` carries
`usedMl: Math.min(priorRight?.usedMl ?? 0, source.annualLimitMl)`, so re-buying does not
reset used ML within a crop year. `normalizeWater` resets only across a crop-year
boundary (intended). **Do not re-report.**

## WRA-03 — Surface drought cutoff visibility and refusal code (Medium; partially closed)

- **Evidence:** `checkIrrigationFeasibility` (line 718) and `applyIrrigateCompletion`
  both apply the cutoff via `wellCapacityMm(... right.sourceType)` →
  `droughtAvailabilityForSource('surface', severity)`. But
  `get_water_status` `rights[].remainingLitres` and
  `fieldDecisionProjection.waterBudget.remainingLitres` use `remainingMlForRight`, which
  ignores drought; and a zero-capacity refusal is reported as `WELL_CAPACITY_EXCEEDED`
  with `enablingTool: 'irrigate_field'` and `remedies: ['reduce_mm','split_across_days','end_drought']`.
- **Impact:** a surface-right holder under drought sees volume they cannot deliver and is
  pointed at reducing/splitting rather than waiting or switching.
- **Fix:** in `water-rights.ts#checkIrrigationFeasibility` add a source-availability check
  before the capacity gate that returns
  `WELL_CAPACITY_EXCEEDED` (or a new `SOURCE_UNAVAILABLE_DROUGHT`) with
  `enablingTool: 'get_water_status'` and `remedies: ['wait_for_drought_end','switch_source']`
  when `droughtAvailabilityForSource(right.sourceType, severity) === 0`; surface the
  drought-adjusted remaining volume in `get_water_status` (`remainingLitres`) and in
  `observe-alerts.ts#WATER_REJECTION_SENTENCES`. Alternatively add a dedicated
  `DROUGHT_SOURCE_CUTOFF` code.
- **Positive regression:** set an active drought (severity ≥ 0.475), hold a surface
  right; `get_water_status` remaining must be drought-adjusted and an `irrigate_field`
  call must refuse with a drought/availability code naming a drought remedy.
- **Negative regression:** drought severity 0 → the same surface right delivers normally
  and `remainingLitres` equals the unadjusted allocation.

## WRA-04 — Expiry boundary grants one extra crop year (Medium)

- **Evidence:** `water-rights.ts#acquireWaterRight` sets
  `expiresYearIndex = yearIndex + Math.max(1, years)`; expired is tested with
  `right.expiresYearIndex < yearIndex` in `ensureFieldWater` (lines 279-282),
  `applyIrrigateCompletion` (1773-1774) and `scoring.ts#waterRightCapitalCents`.
  With a 0-based `yearIndex`, `years = 1` is valid in years `Y` and `Y+1` (two seasons).
- **Impact:** a "1-year" right delivers two crop years of water and two years of NAV
  residual, mis-pricing the term and delaying the forced renewal.
- **Fix:** either store `expiresYearIndex: yearIndex + Math.max(1, years) - 1` (so
  validity is inclusive through the purchase + years − 1 statement) or change the test in
  `ensureFieldWater`, `applyIrrigateCompletion` and `scoring.ts#waterRightCapitalCents`
  to `right.expiresYearIndex <= yearIndex`. Use one boundary everywhere (the same
  predicate should live in a small helper such as `isWaterRightExpired(right, yearIndex)`).
- **Positive regression:** buy `years=1` at year 0 and purchase a 1-season right; at
  `yearIndex=1` the feasibility gate must return `WATER_RIGHT_EXPIRED` and NAV must
  exclude the right.
- **Negative regression:** buy `years=2` at year 0; the right must remain valid in year 1
  and expire at year 2.

## WRA-05 — `buy_water_right` bypasses parcel capability (Medium)

- **Evidence:** `tools/registry/water.ts#buy_water_right` never calls
  `parcelSupportsIrrigation` or checks the parcel's features.
  `water-rights.ts#ensureFieldWater` only applies `parcelSupportsIrrigation` when lazily
  creating a right and accepts any existing `WR-<fieldId>` regardless of features.
- **Impact:** a dryland field, with no `irrigation_pivot`/`home_yard`, can be sold a right
  and then irrigated, defeating the documented parcel-capability gate.
- **Fix:** in `buy_water_right` resolve the parcel features from
  `context.catalog.parcels.parcels` / `field.parcelFeatures` and refuse when
  `!parcelSupportsIrrigation(features)` with a `VALIDATION_ERROR` carrying
  `reason: 'parcel_does_not_support_irrigation'`, `enablingTool: 'inspect_field'`.
  Also optionally apply the same check at `ensureFieldWater` for an existing right when
  `parcelFeatures` is supplied.
- **Positive regression:** a field whose parcel features are `['flood_risk']` (no pivot)
  must refuse `buy_water_right`; a field with `irrigation_pivot` must succeed.
- **Negative regression:** a field with a pre-existing right and no catalog features
  (legacy save) must still allow irrigation (compatibility), but a field with explicit
  features lacking pivot/home_yard must be refused.

## WRA-06 — Re-purchase resets `priorityYear` seniority (Low)

- **Evidence:** `acquireWaterRight` always writes `priorityYear: yearIndex`, discarding
  the previous seniority; `waterPriorityAdvisory` derives `seniority = age / 10`.
- **Impact:** renewing a right drops its seniority/curtailment risk to zero-year
  seniority, an unintended economic penalty on renewal.
- **Fix:** carry `priorRight?.priorityYear ?? yearIndex` in `acquireWaterRight` (renewal
  keeps seniority); if a true new appropriation is intended, expose an explicit
  `resetPriority` flag defaulted false.
- **Positive regression:** buy at year 3, renew at year 5; `priorityYear` remains 3 and
  `waterPriorityAdvisory.seniority` is unchanged.
- **Negative regression:** a brand-new purchase on a field with no prior right gets
  `priorityYear === yearIndex`.

## WRA-07 — Refusal surfaces with no or misleading next tool (Low)

- **Evidence:** `tools/registry/crop-animal-expansion.ts` `set_variable_irrigation`
  failure returns `{ state, code: result.code, data: {} }` with no reason/enabling tool.
  `checkIrrigationFeasibility` `WELL_CAPACITY_EXCEEDED` hardcodes
  `enablingTool: 'irrigate_field'` with `remedies` that include `end_drought` but no
  drought-specific tool pointer.
- **Impact:** minor agent friction; a VRI validation refusal has no message.
- **Fix:** return `data: { fieldId, reason }` and `enablingTool: 'set_variable_irrigation'`
  from the VRI refusal; branch `enablingTool` on the cause in
  `checkIrrigationFeasibility` (drought → `get_water_status`, capacity → `irrigate_field`).
- **Positive regression:** posting a VRI factor of 0.4 returns `VALIDATION_ERROR` with a
  reason; a drought cutoff refusal names `get_water_status`.
- **Negative regression:** a genuine daily-capacity refusal keeps `enablingTool:
  'irrigate_field'` and suggests a reduced mm.

---

## Explicitly checked and not findings

| Check | Current status |
|---|---|
| `acquireWaterRight` expiry formula | present: `yearIndex + max(1, years)` |
| Price handler-derived, caller cannot forge limit/term | source-verified |
| `years` bounded by `MAX_WATER_RIGHT_YEARS = 10` | source-verified |
| `selectWaterSource` filter/sort | source-verified |
| Well / reclaimed / surface drought curves | source-verified |
| `fieldWaterSetbackCheck` consumed at settlement | source-verified |
| `fieldWaterBudgetView` live reader | source-verified |
| `frostGuardActiveOn` live predicate | source-verified |
| `applyWinteriseCompletion` has live callers | source-verified |
| `yield.ts#waterStressFactor` advisory | source-verified |
| `timing-curves.ts#lodgingLossFactor` advisory | source-verified |
| Drainage blowout ×0.15 / blocked outlet ×0.25 | source-verified |
| `manage_water_ops` block/unblock → `setOutletBlocked` | source-verified |
| `repair_tile` (not `repair_tile_blowout`) | source-verified |
| No duplicate water tool registrations | verified |

No Critical or High findings were found.


---

## Implementation status (2027-01-02)

All findings carried by this report are implemented and verified. The tree had already
moved on WRA-01, WRA-03 (drought-adjusted remaining volume), WRA-04 (boundary) and
WRA-05 (`buy_water_right` parcel check) since the 2026-12-29 audit; the remaining pieces
were completed below. Regression coverage lives in
`tests/unit/entity-readiness/water-right-acquisition.test.ts` and the updated
`tests/unit/water-fixes-tariff-observation.test.ts` (WF-08).

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| WRA-01 | Low | Implemented and verified | `tools/registry/water.ts#get_water_status` (`rights[]` adds `acres`, `annualLimitMl`, `usedMl`, `expiresYearIndex`, `expired`), `buy_water_right` response adds `acres`, `expiresYearIndex`; `engine/observe-alerts.ts#waterRightExpiryAlerts` (new); `engine/observe-views.ts` alert fan-in | `water-right-acquisition.test.ts` WRA-01 (2 tests): buy → summary row term/acres; expiry alert present with purchased right and absent with no right |
| WRA-02 | — | Already closed (carried `usedMl`) | — | Existing `water-fixes-winterisation`/acquisition tests remain green |
| WRA-03 | Medium | Implemented and verified | `engine/water-rights.ts#checkIrrigationFeasibility` (`SOURCE_UNAVAILABLE_DROUGHT` gate, drought-specific `enablingTool`/`remedies` on `WELL_CAPACITY_EXCEEDED`), `IrrigationFeasibility` union; `engine/observe-alerts.ts#WATER_REJECTION_SENTENCES` and `waterRejectionEnablingTool`; `tools/tool-codes.ts` | `water-right-acquisition.test.ts` WRA-03 (2 tests); `water-fixes-tariff-observation.test.ts` WF-08 updated from the old `WATER_RIGHT_EXCEEDED` expectation to `SOURCE_UNAVAILABLE_DROUGHT` |
| WRA-04 | Medium | Already closed in tree, regression added | Boundary is `expiresYearIndex <= yearIndex` in `ensureFieldWater`, `applyIrrigateCompletion` and `scoring.ts#waterRightCapitalCents` | `water-right-acquisition.test.ts` WRA-04 (2 tests): 1-year expires in year 1 + NAV 0; 2-year valid in year 1 |
| WRA-05 | Medium | Implemented and verified | `engine/water-rights.ts#ensureFieldWater` refuses an existing right when explicit `parcelFeatures` lack pivot/home_yard; `tools/registry/water.ts#buy_water_right` already returns `NO_IRRIGATION_SYSTEM` for an unserviced parcel | `water-right-acquisition.test.ts` WRA-05 (2 tests): flood_risk parcel refuses, irrigation_pivot succeeds; existing right ignored when features explicit, honoured when absent (legacy) |
| WRA-06 | Low | Implemented and verified | `engine/water-rights.ts#acquireWaterRight` (`priorityYear: priorRight?.priorityYear ?? yearIndex`) | `water-right-acquisition.test.ts` WRA-06: renewal at year 5 keeps the original priority year |
| WRA-07 | Low | Implemented and verified | `tools/registry/crop-animal-expansion.ts#set_variable_irrigation` refusal returns `{ fieldId, reason, enablingTool }`; `checkIrrigationFeasibility` branches `enablingTool` on drought | `water-right-acquisition.test.ts` WRA-07 (2 tests): factor 0.4 returns reasoned error; non-drought capacity refusal keeps `irrigate_field` |

### Intentional behaviour change

- A drought-closed source now refuses irrigation with `SOURCE_UNAVAILABLE_DROUGHT`
  instead of `WATER_RIGHT_EXCEEDED`; the old expectation in
  `tests/unit/water-fixes-tariff-observation.test.ts` (which encoded the audit finding)
  was updated to the new contract.
- A re-purchased right keeps its original `priorityYear` (renewal preserves seniority).
- A field with explicitly unserviced parcel features no longer irrigates from a legacy
  right; fields with no recorded features still resolve as before.

### Environment note

`tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts` IRR-01 fails on
the shared dirty tree with `paused_operator` (operator scheduling, unrelated to these
water changes); it failed identically before and after the edits. Not a water defect.
