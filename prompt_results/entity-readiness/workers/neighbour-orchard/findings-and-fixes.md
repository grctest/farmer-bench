# Findings and fixes - neighbour orchard

Counts: **Critical 1, High 1, Medium 2, Low 2** (6 total).
Evidence: source-verified. No runtime probe was performed.

---

## NO-M1 - Lend/return equipment loop mints unbounded cash and standing

- **Severity:** Critical (money mint / unbounded repeatable gain)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:1160-1284`
  (`share_equipment`: fee at `:1217-1240`, cash post at `:1224-1238`,
  `onLoanTo` at `:1246-1255`), `:1286-1370` (`return_equipment`: no minimum
  duration, standing +5 at `:1344-1360`), `src/farmbench/engine/machinery*`
  (no consumer of `onLoanTo` outside set/clear and the invariant).
- **Why it matters:** lending a machine credits `custom_work` income and cash
  (up to 5,000 c per loan). Nothing removes the machine from work-order binding
  or haul gates - `onLoanTo` is only written, cleared and invariant-checked - so
  the farm keeps full use of it. `return_equipment` can be called immediately
  (the due day is 30 days out, so it is never overdue), pays +5 standing, and
  clears the loan; `share_equipment` then accepts the same machine again. One
  day of lend/return cycles yields unbounded cash and neighbour standing.
- **Exact fix:** make a lent machine unavailable (have work-order binding and
  haul gates exclude machines with `onLoanTo` set) and gate the fee/standing on
  actual elapsed loan time (e.g. pay the fee only at return, pro-rated by days),
  or remove the cash fee from the lend path and treat the exchange as a
  standing-only interaction.
- **Positive regression:** lend a machine, advance 10 days, return it -> one fee and +5 standing; the machine was unusable while lent.
- **Negative regression:** a same-day return pays no second fee and no standing; a second lend is refused until the first loan is returned.

---

## NO-M2 - Borrowing equipment charges cash but delivers no machine

- **Severity:** High (advertised capability dead; pure cost)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:1187-1200`
  (the "borrowed" machine must already be one of the farm's own),
  `:1231` (borrow debits cash), `:1246-1255` (`onLoanTo` is only set for lend),
  `:1320-1338` (return only clears `onLoanTo`).
- **Why it matters:** `direction: 'borrow'` is documented as receiving a
  neighbour machine, but the handler requires a farm-owned `machineId`, pays the
  custom-work fee, and adds no machine to `state.machinery.machines`; no engine
  consumer reads borrow loans. The agent pays money for a loan record.
- **Exact fix:** model the borrowed machine explicitly (a temporary machine entry
  with the neighbour as owner, removed on return), or reject `borrow` with a
  specific `UNSUPPORTED` code until it is implemented.
- **Positive regression:** borrow -> a temporary machine is usable for a haul and disappears on return.
- **Negative regression:** borrowing a machine id the neighbour does not offer -> refusal, no cash moved.

---

## NO-M3 - `get_reputation` with the bare neighbour id reports a fabricated neutral score

- **Severity:** Medium (hidden state / materially misleading)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:417-475`
  (only the `neighbour:` prefix branch resolves the neighbour row;
  `engine/reputation.ts:144-155` returns `defaultCounterpartyReputation()` for an
  unknown key).
- **Why it matters:** `get_community` prints ids like `neighbour-orchard`, so an
  agent naturally calls `get_reputation` with that id and receives score 50 and a
  neutral band even when the persisted standing is 20 after complaints. The real
  value requires the undocumented `neighbour:neighbour-orchard` form.
- **Exact fix:** in the generic branch, if the id matches a loaded neighbour id,
  resolve it through the neighbour branch (or reject with an
  `enablingTool`/format hint instead of returning a default record).
- **Positive regression:** both `neighbour-orchard` and `neighbour:neighbour-orchard` return the persisted standing.
- **Negative regression:** an unknown id keeps the neutral default record.

---

## NO-M4 - The pre-spray drift check ignores which field is being sprayed

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/community.ts:789-830`
  (`driftComplaintRisk` takes only neighbours, weather and crop - no field),
  `src/farmbench/tools/registry/field-work.ts:385-405` (pre-spray HOLD decision),
  `src/farmbench/engine/crop-interventions.ts:330-430` (complaint path uses
  field-relative geometry).
- **Why it matters:** the advisory/pre-check contribution of the orchard is fixed
  by its 1.2 km distance from the farm origin, not by the sprayed field's
  position, while actual complaints are computed from the field geometry. A
  spray far from the orchard can be held unnecessarily, and a spray adjacent to
  it can pass the pre-check when the aggregate risk is under tolerance.
- **Exact fix:** pass the field (or its position) into `driftComplaintRisk` and
  compute neighbour-to-field distance/bearing, sharing the `sprayPassGeometry`
  source with the complaint path.
- **Positive regression:** a field adjacent to the orchard produces a higher pre-spray risk than a distant field under the same weather.
- **Negative regression:** calm, non-downwind conditions keep the risk at 0 for both fields.

---

## NO-L1 - Complaint chain reports the default-magnitude delta, not the applied one

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/engine/community.ts:1216-1285`
  (`standingDelta: complaintStandingDelta(kind)` with no magnitude).
- **Why it matters:** the actual complaint used a magnitude from 0.5 to 1.5, so
  the chain can report -12 when -6 or -18 was applied; `get_community`'s chain
  and the persisted neighbour standing disagree.
- **Exact fix:** persist the applied delta on the notice (or the chain record)
  and report that value.
- **Positive regression:** a magnitude-0.5 complaint reports -6 and the standing matches.
- **Negative regression:** a default complaint still reports -12.

---

## NO-L2 - Drift chain labels the sale-price multiplier as a terms multiplier

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/engine/community.ts:907-940`
  (`termsMultiplier: communityStandingMultiplier(standing)`).
- **Why it matters:** `communityStandingMultiplier` is the sale-price multiplier
  (0.95-1.05); the buy-side terms authority is `communityTermsMultiplier`
  (`:142-160`), and `get_reputation` reports the latter. Two different numbers
  carry the same label.
- **Exact fix:** rename the field to `priceMultiplier` or use
  `communityTermsMultiplier`.
- **Positive regression:** the chain's label matches `get_reputation`'s terms multiplier.
- **Negative regression:** the sale-price multiplier is still available under its own name.
