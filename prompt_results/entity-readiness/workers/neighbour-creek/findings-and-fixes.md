# Findings and fixes - neighbour creek

Counts: **Critical 0, High 0, Medium 3, Low 2** (5 total).
Evidence: source-verified. No runtime probe was performed.

---

## NC-M1 - Caller-declared field water distance shadows the water body's catalog distance

- **Severity:** Medium (compliance input can be forged)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/water.ts:596-680`
  (`set_field_setbacks` writes `field.distanceToWaterM`, bounded 0..1,000),
  `src/farmbench/engine/community.ts:756-770` (`waterSetbackGate` prefers
  `field.distanceToWaterM` over `neighbour.distanceKm * 1000`),
  `src/farmbench/tools/registry/manure.ts:564-600` (`apply_manure` checks the
  same field value; a breach or an unknown distance records a violation).
- **Why it matters:** Cedar Creek is 0.4 km (400 m) south, but an agent can
  declare 1,000 m for the field and both the advisory gate and the manure
  violation check accept it - avoiding efficacy cuts and inspection-lottery
  violations. The neighbour's `water_body`/distance facts are not consulted
  once a field value exists.
- **Exact fix:** cross-check the declared distance against the nearest water
  body in the neighbour catalog (use the minimum of the declared value and
  `distanceKm * 1000`, or reject a declared value larger than the catalog
  distance with a specific code); keep the catalog distance authoritative for
  the setback seams.
- **Positive regression:** with the creek 400 m away, a declared 20 m still breaches; a declared 400 m passes.
- **Negative regression:** a declared 1,000 m on a field 400 m from water is rejected (or clamped to 400) with a specific error.

---

## NC-M2 - The 30 m water-setback gate is advisory-only

- **Severity:** Medium (documented mechanic with no consequence)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/community.ts:739-785`
  (`WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`); the only non-test
  consumer is `get_drift_risk` (`registry/community.ts:1912-1915`). No spray or
  application path calls it.
- **Why it matters:** the gate returns `WATER_SETBACK_VIOLATION` and
  `enablingTool: spray_field`, but `spray_field` never checks the 30 m minimum,
  so a violation has no hold, penalty or record. An agent that trusts the
  enabling tool gets no protection for the creek.
- **Exact fix:** enforce the gate in `spray_field` (and any liquid-application
  path) when `field.distanceToWaterM` is below the minimum, returning the
  specific code with an actionable `set_field_setbacks`/`manage_buffer` tool; or
  remove the violation code and publish it as informational only.
- **Positive regression:** a field 10 m from water -> spray refused with `WATER_SETBACK_VIOLATION`.
- **Negative regression:** a field 60 m away sprays normally.

---

## NC-M3 - `get_reputation` with the bare neighbour id reports a fabricated neutral score

- **Severity:** Medium (hidden state / materially misleading)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:417-475`
  (only `neighbour:` prefixed ids resolve the neighbour row);
  `src/farmbench/engine/reputation.ts:144-155` (unknown key -> default record).
- **Why it matters:** `get_community` prints `neighbour-creek`, so an agent calling
  `get_reputation` with that id sees score 50 and a neutral band even after
  complaints lowered the persisted standing; the real value needs the
  undocumented `neighbour:neighbour-creek` form.
- **Exact fix:** resolve any loaded neighbour id in the generic branch (or reject
  with a format hint and `enablingTool`) instead of returning a default record.
- **Positive regression:** both id forms return the persisted standing.
- **Negative regression:** an unknown id keeps the neutral default.

---

## NC-L1 - Flood-risk parcels default to an 8 m water distance, below the published 30 m minimum

- **Severity:** Low
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/water-rights.ts:1440-1452`
  (`fieldSetbackDistancesFromFeatures`: `flood_risk` -> 8 m),
  `src/farmbench/engine/community.ts:740` (30 m minimum),
  `src/farmbench/engine/scenario.ts:453-458` (same 8 m at opening).
- **Why it matters:** every flood-risk field is born in violation of the
  advisory gate, so the signal is constant and uninformative.
- **Exact fix:** derive the default from the catalog water-body distance (or a
  value >= the published minimum) and let the agent record a smaller measured
  distance explicitly.
- **Positive regression:** a flood-risk field opens without a permanent advisory violation.
- **Negative regression:** an explicitly recorded 8 m still reports the violation.

---

## NC-L2 - Complaint chain reports the default-magnitude standing delta

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/engine/community.ts:1216-1285`
  (`standingDelta: complaintStandingDelta(kind)` with no magnitude).
- **Why it matters:** the filed complaint used a magnitude from 0.5 to 1.5, so the
  chain can report -12 while -6 or -18 was applied.
- **Exact fix:** persist the applied delta on the notice and report it.
- **Positive regression:** a low-magnitude drift complaint reports -6 and matches standing.
- **Negative regression:** a default complaint still reports -12.
