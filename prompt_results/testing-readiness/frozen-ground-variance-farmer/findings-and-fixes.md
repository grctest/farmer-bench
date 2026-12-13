# Findings and fixes - frozen-ground-variance farmer

Ranked by severity. Runtime is **not re-probed**; findings are source-derived.

---

## F1 - MEDIUM - The state-stamped winter variance has no producer or enabling tool

**Evidence**

- `src/farmbench/engine/manure-storage.ts` declares `extendedSystems.manureVariances` and
  `ManureVarianceRecord`.
- `src/farmbench/engine/manure-application.ts#manureVarianceActive` and
  `manure-storage.ts#applyFinishedCompost` read it.
- No tool, event, Night pass or script in `src/` appends one (grep); only tests inject it directly
  (`tests/unit/manure-fixes-gates.test.ts`).
- `apply_manure` correctly ignores the caller boolean, but the ignored argument names no enabling
  tool, because none exists.

So a compliant agent can never get the documented exemption, and the "state-stamped variance"
path is untestable in normal play.

**Fix**

Add one bounded regulator path, e.g. `manage_water_ops action=request_dnr_variance` (or a
`compliance` tool handler) that appends a validated
`{ id: 'VAR-<n>', issuedYearIndex, issuedDay, kind: 'emergency_dnr_variance' }` to
`extendedSystems.manureVariances` for the current crop year, priced/limited by a published
constant, and echo a caller boolean as ignored with `enablingTool` naming that tool. Add an
invariant for the seam (see F5). If no such path is desired this year, document the exemption as
fixture-only in `lat.md/environmental-systems.md#Manure application`.

**Regression scenarios**

- Positive: without a persisted variance, a frozen-ground winter spread is cut and records the
  winter violation even when the caller passes `emergency_dnr_variance: true`.
- Negative: after the state variance is issued for the current year, the winter-rule violation is
  not recorded for that year; the next year it applies again.

---

## F2 - MEDIUM - One spread can append several violations and multiply the penalty repeatedly

**Evidence**

`src/farmbench/tools/registry/manure.ts#applyManure`:

- winter rule (`manure_window`) and the independent soil-temperature branch (`manure_frozen`) both
  fire on the same frozen ground, giving `0.5 * 0.5` efficacy and two records;
- `manure_runoff` can be recorded up to four times in one call (unknown distances, setback
  breach, late incorporation, unsafe store);
- the repeat test at lines 638-648 reads `flagged` after those writes, so "prior" breaches include
  this call's own records and a first application can escalate to `community_complaint`.

`src/farmbench/engine/compliance.ts#recordViolation` appends unconditionally.

**Fix**

- Snapshot `priorRunoffBreaches` from `state` before any record in this call.
- Accumulate this call's breach reasons into one list and call `recordViolation` once per kind
  (one `manure_runoff` with a combined reason, one `manure_window`, and skip
  `manure_frozen` when the winter assessment already reports `frozen_ground`).
- Alternatively, dedupe in `recordViolation` by `(kind, fieldId, herdId, yearIndex, day)` and
  return the state unchanged on a duplicate.

**Regression scenarios**

- Positive: a single winter spread on frozen ground with a setback breach records at most one
  `manure_window`, one `manure_frozen` (or none when covered by the winter rule) and one
  `manure_runoff`, and efficacy is cut once per distinct rule.
- Negative: two genuinely separate spreads on different days still record their own violations;
  the repeat-runoff escalation fires only on the fourth distinct prior breach.

---

## F3 - LOW - The snow-covered winter branch is unreachable from the tool

**Evidence**

- `src/farmbench/engine/manure-application.ts#MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm`
  is `10`.
- `src/farmbench/tools/registry/manure.ts` line 475 computes
  `snowCoverCm = precipMm > 0 && tMinC <= 0 ? 5 : 0` - always below 10 (the compost path in
  `manure-storage.ts` uses the same 5 cm proxy).

So `snow_covered_ground` can never be a reason; only frozen ground can.

**Fix**

Derive snow cover from a persisted or accumulated snow-depth estimate (snowfall accumulation
minus melt) and pass that, or at minimum use a threshold-reaching proxy when freezing
precipitation is present. Keep `10` cm as the calibrated band.

**Regression scenarios**

- Positive: a freezing, precipitating winter day with an accumulated cover above 10 cm reports
  `snow_covered_ground` and the winter violation.
- Negative: a dry freezing day reports only `frozen_ground` (when applicable), not
  `snow_covered_ground`.

---

## F4 - LOW - Caller variance key is silently ignored outside the calibrated branch

**Evidence**

`manure.ts` lines 480-484 push `emergencyDnrVariance` into `ignoredArgs` only inside
`if (useCalibratedWinter)`. On a non-calibrated application the declared argument disappears
without an echo, which the ignored-argument policy forbids
(`lat.md/tool-domains.md#Ignored argument policy`).

**Fix**

Move the `hasArg`/`booleanArg` echo above the `useCalibratedWinter` branch so any supplied
variance key is always reported in `ignoredArgs` (with the enabling tool once F1 exists).

**Regression scenarios**

- Positive: a small-farm call with `emergency_dnr_variance: true` returns
  `ignoredArgs: ['emergencyDnrVariance']`.
- Negative: an unsupplied key adds nothing to `ignoredArgs`.

---

## F5 - LOW - Persisted efficacy and variance seam are not validated by the invariant hub

**Evidence**

- `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` checks mass
  identities but not `efficacyFactor` (should be finite in `(0,1]`).
- `extendedSystems.manureVariances` has no entry check: no id uniqueness, no bounded year/day, no
  closed `kind`.

A forged snapshot could carry `efficacyFactor: 5` (over-crediting every later MRTN read) or an
invalid variance.

**Fix**

Extend `assertManureApplicationRecords` with an `efficacyFactor` bound, and add
`assertManureVariances` (unique non-empty ids, `issuedYearIndex >= 0`, `issuedDay` 1..365, kind
`emergency_dnr_variance`, bounded length) called from
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

**Regression scenarios**

- Positive: a record with `efficacyFactor: 0.25` and one valid variance passes.
- Negative: `efficacyFactor: 0` or `1.5`, a duplicate variance id or an unknown kind throws a
  `TypeError` at the phase boundary.

---

## F6 - INFO - A state variance does not lift the separate frozen-soil efficacy cut

**Evidence**

Even with `manureVarianceActive` true, `manure.ts` lines 518-526 still halve efficacy and record
`manure_frozen` when `field.soil.temperatureC <= 0`.

This is arguably correct (the variance authorises the act, not runoff loss), but it means the
exemption never restores full nutrient credit on frozen ground, which may surprise an operator.

**Fix (documentation)**

State in `lat.md/environmental-systems.md#Manure application` that the variance lifts the winter
ban only, while frozen-ground runoff loss and its record remain.
