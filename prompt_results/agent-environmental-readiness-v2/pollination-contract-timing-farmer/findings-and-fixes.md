# Findings and fixes - pollination contract timing

Ranked by severity. Counts: **Critical 0, High 0, Medium 3, Low 2.**

---

## F38-1 - Contract acceptance relocates hives for free

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:475`
  (`manageApiaryContracts`, seam rewrite after `accept_contract`)
- **Why:** Accepting an offer rewrites each reserved colony's seam `fieldId` to the contracted field
  with no `repositionCost`, no `hiveMoveStress` and no `requireStandPlan` check. Every other hive
  move (`manageBeesPlace`/`manageBeesReposition`) charges distance cost, may stress the colony and
  requires a stand plan for contracted colonies
  (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:119`). Acceptance is therefore a free
  teleport that bypasses the paid, briefed-move design.
- **Exact fix:** In the `accept_contract` branch, either require a `standPlanId`/`hiveMovePlan`
  for each colony and route the seam update through the same move path, or charge
  `repositionCost({colonies: colonyIds.length, distanceKm})` and apply
  `hiveMoveStress({planned: false})` health loss when no plan exists, posting to
  `professional_fees`/`cash` like `manageBeesReposition`.
- **Positive regression:** accepting a contract without a move plan either fails with
  `STAND_PLAN_REQUIRED` or posts a reposition cost and a `HIVE_MOVE_STRESS` notice.
- **Negative regression:** a briefed move (plan id present) relocates with no stress and the
  contract still settles normally.

---

## F38-2 - Booking-deposit ledger direction contradicts its cash gate

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:441`
  (cash gate) and `:490` (deposit posting)
- **Why:** The gate refuses acceptance when `state.finance.cashCents < feeDepositCents`, implying
  the farmer pays the deposit. The posting is `cash` **debit** / `custom_work` **credit**, and in
  this chart a cash debit is an inflow (compare the pollination-income posting at
  `src/farmbench/engine/bees.ts:1745`). As written a cash-poor farmer is refused even though the
  action would increase cash. The settlement later subtracts the deposit from the night payable
  (`src/farmbench/engine/bees.ts:1650`), which is only coherent if the deposit was an advance
  *receipt*.
- **Exact fix:** Decide the intent. If the beekeeper receives the booking deposit, remove the
  `INSUFFICIENT_FUNDS` gate. If the beekeeper pays a deposit, flip the posting to `cash` credit /
  `custom_work` debit and keep the gate. Document the choice in `lat.md/livestock.md`.
- **Positive regression:** for a farmer with zero cash, acceptance either succeeds and increases
  cash (receipt model) or fails only in the pay model.
- **Negative regression:** the settlement invariant still re-derives `settlementCents` from kind and
  fee factor in both models.

---

## F38-3 - Offer ids embed mutable GDD-derived days

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:188`
  (`offerId = POLL-${year}-${field}-${startDay}-${endDay}`), key parser at `:52`
- **Why:** The offer id changes whenever the GDD projection moves, so an id captured by an agent
  goes stale within a day or two. A `STALE_OFFER` recovery path exists (`:332`) but forces a retry
  and an id that doubles as a date is fragile in logs and plans.
- **Exact fix:** Use a stable id (`POLL-${year}-${field}-${sequence}`) and carry the window as
  separate fields; keep the stale-window check by comparing the stored window against the fresh
  projection. Keep `STALE_OFFER` returning `freshOfferId`.
- **Positive regression:** the same contract keeps its id across several days of offer listings.
- **Negative regression:** accepting an id whose window has shifted still returns `STALE_OFFER`.

---

## F38-4 - Bloom window is a constant-dailyGDD projection, not an integrated forecast

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:95`
- **Why:** The projection uses only today's `gddForDay` repeated across the window to solve for the
  50%/70% target days. A heat wave or cold snap moves real flowering materially, so the offered
  window can mislead an agent into renting at the wrong time. The engine later measures real
  overlap with `stageForGdd` (`src/farmbench/engine/bees.ts:1466`), so the offer and the settlement
  are based on different timing models.
- **Exact fix:** Integrate a short forecast (`forecastWeather` / `predictedFloweringDayFor`) over the
  window instead of a constant daily GDD, publish the assumed rate and mark the window advisory,
  and re-issue offers daily. Keep `settlementRisk` derived from the same integrated projection.
- **Positive regression:** a cold snap extends the projected window in the next offer listing.
- **Negative regression:** a stand already `flowering` still offers `crop in bloom` immediately.

---

## F38-5 - Settlement risk is priced from the advertised label, not the recorded basis

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:1641`
- **Why:** `settlementRiskFactor` reads `contract.settlementRisk` (the label advertised at offer time).
  If the offer was `crop in bloom` (factor 1) but the delivered proof is weaker, the code only
  annotates a `riskMismatch` note (`:1691`) without re-pricing. The label can therefore be more
  favourable than the delivery warrant.
- **Exact fix:** Recompute the risk factor from the recorded `deliveryBasis` (bloom overlap,
  forage, coordination) at settlement, and use the advertised factor only as a cap.
- **Positive regression:** a contract advertised as `crop in bloom` but delivered with zero overlap
  settles as booking.
- **Negative regression:** a fully aligned delivery keeps factor 1.
