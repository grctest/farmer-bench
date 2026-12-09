# Findings and fixes - pollination contract timing

Ranked by severity. Counts: **Critical 1, High 0, Medium 3, Low 2** (6 findings
after the enhancement pass; original counts were Critical 0, High 0, Medium 3, Low 2).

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
- **Re-verified:** the `accept_contract` branch rewrites seams at `registry-apiary-contracts.ts:477-489`
  with no `requireStandPlan`, `repositionCost` or `hiveMoveStress`; the paid/briefed path is
  `registry-livestock-bees-actions.ts:130-151` and `:1288-1293`, with `requireStandPlan`
  (`registry-apiary-upkeep.ts:119-150`) (source-verified).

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
- **Re-verified:** cash gate at `registry-apiary-contracts.ts:441-450`; posting `cash` debit /
  `custom_work` credit at `:490-508`. `cash` is an asset with debit-normal balance
  (`ledger.ts:63`, `accountBalanceCents` at `:357-373`), and pollination income posts the same
  direction (`bees.ts:1739-1756`). Settlement subtracts `depositAppliedCents` from the payable
  (`bees.ts:1650-1676`) (source-verified).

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
- **Re-verified:** id template at `registry-apiary-contracts.ts:188`; key parser `:52-66`;
  `STALE_OFFER` with `freshOfferId` at `:332-351` (source-verified).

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
- **Re-verified:** `dailyGdd` is computed from today's `weatherForRunDay` and reused for both
  offsets (`registry-apiary-contracts.ts:89-118`); settlement measures realised overlap with
  `stageForGdd` (`bees.ts:1466`; `phenology.ts:465`) (source-verified).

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
- **Re-verified:** `settlementRiskFactor` reads `contract.settlementRisk`
  (`bees.ts:1641-1643`) and feeds `feeFactor` (`:1644-1648`); the mismatch only annotates
  `riskMismatch` (`:1691-1693`, notes at `:1717-1725`) (source-verified).

## New findings (enhancement pass)

## NEW-01 · Critical · Cancelling an accepted contract leaves the booking deposit posted, so accept/cancel mints cash

- **Severity:** Critical (money mint under the current ledger direction).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts`
  `manageApiaryContracts` - deposit posting in the `accept_contract` branch at `:490-508`,
  cancellation at `:265-317` (no ledger reversal).
- **Why:** acceptance posts `cash` debit (an inflow; cash is debit-normal,
  `ledger.ts:357-373`) / `custom_work` credit for `feeDepositCents`. `cancel_contract` removes the
  contract and its seams but never reverses that posting, and it charges no cancellation fee
  (`:313-314`). After cancellation the offer is regenerated and the same colonies are unreserved,
  so accept -> cancel -> accept can repeat and each cycle credits 25% of
  `feeCentsPerHive * colonyIds.length` to cash with no offsetting obligation. If the direction is
  instead fixed per F38-2 (farmer pays), the same code path silently forfeits the farmer's deposit
  on cancel.
- **Exact fix:** on cancellation, either reverse the deposit posting (refund) or move it to a
  forfeit/booking income account with an explicit policy, and make the accept/cancel cycle
  idempotent with a ledger once-key per contract. Decide together with F38-2 so the direction and
  the cancellation treatment agree.
- **Positive regression:** accept then cancel returns cash to its pre-accept value (refund model)
  or books the deposit as forfeited income exactly once (forfeit model), and a second accept of
  the same offer cannot credit the deposit twice.
- **Negative regression:** a contract that settles normally still nets the same total as today
  (deposit + night payable = settlement), and cancellation after the window starts remains
  refused.

## Enhancement pass summary

- **Confirmed (5):** F38-1, F38-2, F38-3, F38-4, F38-5.
- **Corrected (0).**
- **Invalidated (0).**
- **New (1):** NEW-01 (Critical, accept/cancel deposit mint).
- Counts: confirmed/corrected/invalidated/new = 5/0/0/1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-APIARY-DEPOSIT` - Pollination deposit refunded once on cancel; re-accept refused. Source: `tools/livestock/registry-apiary-contracts.ts`. Test: `tests/unit/engine/enh-apiary-deposit.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F38-1 | Medium | OPEN | `accept_contract` still rewrites seams (`registry-apiary-contracts.ts:531-545`) with no `repositionCost`, `hiveMoveStress` or `requireStandPlan`; no register fix. |
| F38-2 | Medium | OPEN | Deposit still posts `cash` debit / `custom_work` credit (`registry-apiary-contracts.ts:546-566`) behind an `INSUFFICIENT_FUNDS` gate (`:494-506`); the refund fix keeps the advance-receipt model (test `enh-apiary-deposit.test.ts:69-74`) but the gate contradiction is unresolved. |
| F38-3 | Low | OPEN | Offer id still embeds projected days: `POLL-${yearIndex}-${fieldId}-${startDay}-${endDay}` (`registry-apiary-contracts.ts:207`) with the key parser at `:52-70`. |
| F38-4 | Medium | OPEN | Offers still reuse one day's `dailyGdd` (`registry-apiary-contracts.ts:114-128`) while settlement measures realised overlap (`bees.ts:1466`); no integrated forecast. |
| F38-5 | Low | OPEN | `settlementRiskFactor` still reads the advertised `contract.settlementRisk` (`bees.ts:1641-1643`) and the mismatch only annotates (`:1691-1693`). |
| NEW-01 | Critical | FIXED FIX-APIARY-DEPOSIT | `registry-apiary-contracts.ts:320-345` now refunds the deposit once under a retained once-key and `:479-493` refuses re-accept; regression `tests/unit/engine/enh-apiary-deposit.test.ts:58-111`. |

Counts: 6 dispositioned - 1 fixed, 0 duplicate, 0 by-design, 0 deferred, 5 open, 0 needs-runtime.
<!-- closure-pass:end -->
