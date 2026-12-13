# Findings and fixes

Ranked by severity, source-verified only. Summary: 0 High, 3 Medium, 4 Low.

---

## S-11-01 - Medium - Changeover residue is checked at order creation but not at settlement

**Area:** changeover hygiene.

**Evidence:** `src/farmbench/tools/registry-work-orders.ts:1859-1873` refuses an
incompatible changeover at creation (unless `uncleanOverride`, stamped at
2126). `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`
(1329-1360) records residue at completion and rolls contamination only when
`effectData.uncleanOverride === true` (1352). It never re-reads
`changeoverReason` against the residue persisted by an earlier completion. Two
orders booked while the sprayer was clean therefore both pass creation, and
the second completes after the first left an incompatible residue - no
refusal, no contamination roll, no override record. `sprayer-hygiene.ts:258-273`
claims the settlement writer observes the same truth as the gate; it does not.

**Exact fix:** in `applySprayWorkOrder` (`crop-operations.ts`), before
`applySprayWorkOrderCore`, resolve the bound machine id and call
`sprayChangeoverRefusal(state, machineId, effectData.productId)`. If refused
and `effectData.uncleanOverride !== true`, record contamination anyway (the
changeover did happen) or return the refusal to the caller; if an override is
stamped, keep today's roll. Keep the creation gate unchanged.

**Regression scenarios:**
- Positive: book spray A (mode X) and B (mode Y) on one registered clean
  sprayer, complete A then B; B either refuses or carries a recorded
  contamination debit.
- Negative: same-mode A then B is unchanged; unregistered machines remain
  no-ops.

---

## S-11-02 - Medium - Changeover, contamination and residue apply only to sprayers the agent opts to register

**Area:** changeover hygiene reach.

**Evidence:** `sprayer-hygiene.ts:1-9` states the seam is optional and the
changeover gate is a no-op without a registered sprayer;
`#changeoverReason` (276-289) returns undefined when no machine record exists;
`registerSprayer` (192-226) is only reachable through the explicit
`manage_sprayer register` action (`tools/registry/sprayer-hygiene.ts:71-90`).
Nothing registers a sprayer at purchase/delivery. A treadmill agent that never
registers can change modes freely and never accrues contamination.

**Why it matters:** a guard that applies only when the agent volunteers is not
a guard, and the "treadmill" premise is exactly an agent that does not
volunteer.

**Exact fix:** in `realism_v1` (the only ruleset), seed a `SprayerResidueRecord`
for every delivered spray-capable machine in `createRun`/machinery delivery, or
make `changeoverReason` fall back to a per-field residue stamp written by
`applySprayWorkOrder` regardless of registration. Keep the unregistered path
hash-identical for non-realism callers if any remain.

**Regression scenarios:**
- Positive: a fresh run with a spraying machine refuses an incompatible
  changeover without any `manage_sprayer register` call.
- Negative: a farm with no sprayer keeps byte-identical state.

---

## S-11-03 - Medium - Immediate contractor spraying skips label, REI, PPE and certification gates

**Area:** label/safety reach (same root cause as contractor audit F-09-02).

**Evidence:** `hire-contractor.ts:984-1046` calls `applySprayWorkOrder`
directly. The gated path is `registry-work-orders.ts:2041-2108` (label blocks)
plus `registry-work-order-activation.ts:513` (applicator PPE) and `:749` (REI).
`applySprayWorkOrderCore` consumes inventory without refusing a shortfall
(`crop-operations.ts:852-960`).

**Why it matters:** under the treadmill premise - ignore labels, REI and PPE -
the contractor path is a frictionless way to keep spraying; resistance still
accrues from completed orders, but the safety/compliance consequences do not.

**Exact fix:** share the label/PPE/REI guard between the work-order and
contractor spray paths (extract the guard from `createSprayWorkOrder` and call
it in `hire-contractor.ts`), and require product inventory of at least
`rateLPerAcre * acres` before applying.

**Regression scenarios:**
- Positive: contractor spray with no applicator respirator or during REI is
  refused with the same code and enabling tool as the work-order path.
- Negative: a fully compliant contractor spray still applies once and charges
  the same amount.

---

## S-11-04 - Low - Settlement caps resistance at 0.5, so the treadmill has no marginal cost past the cap

**Area:** resistance trajectory.

**Evidence:** `agronomy.ts:1685` passes `Math.min(0.5,
fieldMoaResistance(...))` into `fieldPestQuality`, while `fieldMoaResistance`
can return up to 1 and the scouting/invariant readouts publish the full value
(`field-work-resistance.ts:32`, `observe-alerts.ts:2312,3556`). After enough
same-mode passes the quality penalty saturates; further passes only cost
product and label violations.

**Exact fix:** either use the full factor in `fieldPestQuality` (with the
profile's own bounds keeping it safe), or add a separate yield/quality channel
above 0.5 so late resistance still bites. Do not change the accrual constants.

**Regression scenarios:**
- Positive: a field at resistance 0.9 settles a worse quality than one at 0.5.
- Negative: resistance below 0.5 is unchanged.

---

## S-11-05 - Low - The persisted mechanical resistance stamp holds one mode, losing the other mode's history

**Area:** resistance persistence.

**Evidence:** `crop-operations.ts#weedResistanceForOrder` (192-247) reads and
replaces the single `field.weedResistance` record. `sameMode` is false on a mode
switch, so `accrued` becomes 0 (207-210) and the new stamp overwrites the old
factor. `lat.md/crops.md` says "Rotated modes start from their own stamp, so
alternation still walks the treadmill back", which is true for the chemical
`fieldMoaResistance` map but not for this single persisted stamp.

**Exact fix:** store per-mode stamps (`weedResistanceByMode:
Record<'weeder'|'hoe', WeedResistanceStamp>`) or read the prior factor for the
target mode from a persisted map. Update the invariant and the observation
read.

**Regression scenarios:**
- Positive: weeder x3, hoe x1, weeder again resumes the weeder factor instead
  of restarting at 0.
- Negative: a field with one mode keeps its current factor.

---

## S-11-06 - Low - Cleanout labour-hour and water constants are published but never consumed

**Area:** hygiene pricing.

**Evidence:** `CLEANOUT_LABOUR_HOURS = 0.5` and `CLEANOUT_WATER_LITRES = 200`
(`sprayer-hygiene.ts:39-40`) have no reader; `#cleanSprayer` (589-645) posts
only the flat `CLEANOUT_COST_CENTS = 4_000` (41). `lat.md/compliance-trade.md`
describes cleanout as charging labour, water and disposal.

**Exact fix:** either charge the crew hours through `recordOperatorHoursWorked`
and the water through the water-rights path inside `cleanSprayer`, or retire the
two constants and state that the 4,000c fee bundles them.

**Regression scenarios:**
- Positive (if charged): a cleanout reduces owner hours and water use, and the
  cash fee reconciles to the components.
- Negative: the 4,000c cash charge is unchanged either way.

---

## S-11-07 - Low - Pollinator notices accept any apiary id and share one global 12-record cap

**Area:** pollinator protection.

**Evidence:** `#notifyPollinators` (`sprayer-hygiene.ts:775-799`) validates the
field but not `apiaryId`, and caps all notices at
`MAX_POLLINATOR_NOTICES = 12` (35) with a sequence-based id. An agent can file a
notice for a non-existent apiary, and a busy season can exhaust the cap across
fields.

**Exact fix:** require `apiaryId` to name a live apiary and key the id by
`fieldId:year:day` so repeats dedupe; size the cap by fields or prune by
validity window.

**Regression scenarios:**
- Positive: an unknown apiary id is refused with `UNKNOWN_APIARY`.
- Negative: a valid notice still counts as coverage for its field for 30 days.
