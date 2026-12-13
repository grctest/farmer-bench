# Findings and fixes - collateral lien sale guard (re-run)

Fresh audit of current source. Ranked Critical/High/Medium/Low. Evidence class: source-verified
(file:line) unless noted. No runtime probe was authorized by the re-run rules.

Summary: Critical 0, High 0, Medium 2, Low 4.

Core result first: **the guard and the remedy are live, not advisory.**

---

## CL-01 - `sell_product` checks the lien against the product id, not the lot id being sold

- **Severity:** Medium
- **File/symbol:** `src/farmbench/tools/registry/markets.ts#sell_product`;
  `src/farmbench/engine/lender.ts#lienSaleGuard`
- **Live-caller chain:** `sell_product` invoke (`markets.ts:905-1109`) -> `lienSaleGuard`
  at `markets.ts:992` -> later lot selection by `sellLivestockProduct`
  (`markets.ts:1017-1021`), residue candidates filtered by product at `:1043-1046`.
- **Why:** the pledge marker is `collateral_pledge:<lotId>` (`finance-credit.ts:859`;
  `lender.ts:641-651`), and `lienSaleGuard` expects that collateral id (`lender.ts:846-853`).
  A product id is never a pledge key, so a pledged receipted product lot is not detected and
  can be sold. The finished-good branch of the same tool is guarded by `lot.id`
  (`markets.ts:752`), showing the intended pattern.
- **Exact fix:** before settling, resolve the lots that will be consumed and run
  `lienSaleGuard(applications, lot.id)` on each (or reuse the fish-specific guard where
  applicable); on a block return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'`.
- **Positive regression scenario:** pledge a receipted honey lot, call `sell_product`; it is
  refused, `get_lender_status` still lists the lot, and after `pay_off_lien` + `release_lien`
  the sale succeeds.
- **Negative regression scenario:** an unpledged product lot sells for exactly the same revenue as today.

---

## CL-02 - Pledgeable collateral is narrower than the tool description and the borrowing base

- **Severity:** Medium
- **File/symbol:** `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral`;
  `src/farmbench/engine/lender.ts#resolveCollateralValueCents`,
  `#eligibleCollateralFromState`
- **Why:** the description promises "grain, equipment or livestock" (`finance-credit.ts:781-783`),
  but the resolver accepts only machines, structures and receipted lots
  (`lender.ts:710-743`) - livestock is rejected with `UNKNOWN_COLLATERAL`. The borrowing base
  counts tagged livestock and owned-land equity (`lender.ts:233-305`), so those assets raise
  credit without ever being pledgeable, and the lien guard is never consulted for their sale.
- **Exact fix:** either add herd/parcel resolution and guard their sale outlets, or change the
  description to "grain, equipment or structures" and document that livestock/land enter the
  base unpledged in `lat.md/finance.md#Lender covenants and collateral`.
- **Positive regression scenario:** pledging a herd either records a pledge that blocks its sale,
  or is refused with a description that does not mention livestock; the base is unchanged.
- **Negative regression scenario:** machine, structure and lot pledges resolve and block as today.

---

## CL-03 - The collateral-sale covenant is armed by a refused sale attempt, not an actual sale

- **Severity:** Low
- **File/symbol:** `src/farmbench/tools/registry/markets.ts`, `leases.ts`, `logistics.ts`,
  `machinery.ts`, `markets-specialty.ts`; `src/farmbench/engine/lender.ts#covenantInputsFromState`
- **Why:** `COVENANT_COLLATERAL_SALE_MARKER` (`engine/credit.ts:938-940`) is written only in the
  blocked branch (`markets.ts:758`, `leases.ts:1083`, `logistics.ts:1495`, `machinery.ts:1512`,
  `markets-specialty.ts:960`), so nothing was sold. At day 306 this can price a 25,000-cent
  waiver for an attempted sale. Conversely the unguarded product branch writes no marker even
  when a pledged product lot is actually sold (CL-01).
- **Exact fix:** rename to `collateral_sale_attempt_without_consent` and update the covenant
  name/notice, or write the marker only when an unconsented sale completes (which CL-01 shows
  is possible).
- **Positive regression scenario:** a blocked attempt creates no breach/fee; an actual
  unconsented sale does.
- **Negative regression scenario:** a sale after `release_lien` sets no marker.

---

## CL-04 - `LIEN_LOCK_MODE` still reports `memo_only` / `enforced: false`

- **Severity:** Low
- **File/symbol:** `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE`,
  `#describeLienLock`
- **Why:** the constant and readout (`transaction-friction.ts:362-390`) claim the pledge
  writer, release verifier and Night enforcement "do not exist yet"; they exist
  (`finance-credit.ts:778`, `895`, `995`; `lending-night.ts:168`), and the sale guard is a hard
  refusal. The published status understates the mechanism.
- **Exact fix:** update the constant/readout (e.g. `'guarded'`, `enforced: true`) with a
  rationale naming `lienSaleGuard`, or derive `enforced` from one list of guarded outlets.
- **Positive regression scenario:** `describeLienLock()` agrees with an actual blocked sale.
- **Negative regression scenario:** consumers that print the string keep working.

---

## CL-05 - The `capex_cap` covenant is fed only by machinery acquisitions

- **Severity:** Low
- **File/symbol:** `src/farmbench/engine/credit.ts#withCovenantCapex`;
  `src/farmbench/tools/registry/machinery.ts` (sole caller)
- **Why:** `withCovenantCapex` (`credit.ts:959-976`) is called only at
  `machinery.ts:1291`; structures and land improvements never add to `capex_cents`, so the
  published 200,000-cent cap can be exceeded through non-machinery capital without a breach.
- **Exact fix:** call it from every capital-acquisition path, or derive capex from the year's
  capital-asset ledger activity.
- **Positive regression scenario:** a structure purchase pushes `capex_cents` over the cap and
  breaches at day 306.
- **Negative regression scenario:** routine operating expenses never count as capex.

---

## CL-06 - Covenant pricing starts only at day 306, so an early breach is visible but unpriced

- **Severity:** Low
- **File/symbol:** `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY`,
  `#checkLenderCovenants`; `src/farmbench/engine/finance/lending-night.ts:168`
- **Why:** `get_lender_status` reports a breach from day 1 (`finance.ts:1389-1398`), but no fee,
  step-up or default occurs until day 306 (`lender.ts:98`, `:1074`) - ~275 days of disclosed
  breach with no consequence. The review window is days 1-30 (`lender.ts:37-41`).
- **Exact fix:** run the check during the review window, or add `nextPricedCheckDay` to the
  status payload so the unpriced window is explicit.
- **Positive regression scenario:** a breach during review gets its remedy at the review date.
- **Negative regression scenario:** day-306 behavior and waiver idempotency keys are unchanged.

---

## Verified as working (not findings)

- `lienSaleGuard` is live at the sale outlets in `02-sale-probe-and-lien-guard.md`, including
  the finished-good lot guard and the elevator path.
- `release_lien`/`pay_off_lien` are a payoff-gated pair: `release_lien` refuses without a payoff
  marker (`finance-credit.ts:889-899`), `pay_off_lien` posts a balanced operating-loan/cash entry
  and syncs debt (`:1025-1054`), and `recordLienRelease` requires a pledge and a payoff
  (`lender.ts:798-816`).
- The covenant remedy moves cash: balanced posting plus `finance.cashCents` sync
  (`lender.ts:1113-1136`), and the persisted step-up is applied by the next interest accrual
  (`lending-night.ts:74-88`).
- The covenant check runs on live state and NAV every Night from day 306 (`lending-night.ts:168`).
- The agent can observe pledge/breach state (`finance.ts:1508-1655`;
  `observe.ts#lenderObservation`).
