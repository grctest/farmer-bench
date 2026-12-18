# Findings and fixes: collateral → lien → rating → solvency

Evidence: **source-verified**. No runtime probe was run; no test command was executed.

Severity ranking: **Critical** none · **High** F-01 · **Medium** F-02, F-03 · **Low** F-04.

---

## F-01 (High) — Three community outlets dispose of pledged lots without `lienSaleGuard`

- **Where (exact symbols):**
  - `src/farmbench/tools/registry/community.ts#deliver_to_coop` (`:511`; guard region `:589-605`, settlement `:732` via `sellSpotLot`).
  - `src/farmbench/tools/registry/community.ts#trade_with_neighbour` action `sell` (`:881`; guard `:998-1010` via `neighbourSaleBlock`, bu settlement `:1102` via `sellSpotLot`, non-bu inventory write `:1118-1141`).
  - `src/farmbench/tools/registry/community.ts#donate` (`:1386`; guard `:1467-1481` via `lotConsumptionBlock`/`neighbourSaleBlock`, inventory write `:1482-1506`).
  - Engine gates that omit lien: `src/farmbench/engine/community.ts#neighbourSaleBlock` (`:372`) and `#donationOutletDecision` (`:278`) — both check food-safety, residue, grade and traceability, never `isCollateralPledged`/`lienSaleGuard`.
  - Authoritative guard that is skipped: `src/farmbench/engine/lender.ts#lienSaleGuard` (`:844`), `#lienSaleStatusForLot` (`:893`). `src/farmbench/engine/markets.ts#sellSpotLot` (`:932`) also has no lien check.
- **Why it matters:** every other consumed-lot outlet refuses a pledged lot with `SALE_REQUIRES_LIEN_RELEASE` and names `pay_off_lien`/`release_lien`, but these three consume inventory and post cash (or standing) with only the food-safety gate. A pledged asset therefore does **not** bind every sale, which is the central claim of this seam. `lat.md/finance.md#Credit and debt#...#lienSaleStatusForLot` currently claims the donation path asks the shared query; the source does not. This broadens the prior audit's F1, which named only `deliver_to_coop` and `donate`.
- **Fix (exact):** import `lienSaleStatusForLot` in `src/farmbench/tools/registry/community.ts` and, immediately after resolving `lot` and before any `neighbourSaleBlock`/`sellSpotLot`/inventory write in all three handlers, add:
  `const lien = lienSaleStatusForLot(state, lot.id); if (lien.saleBlocked) return { state, code: lien.code, data: { lotId: lot.id, enablingTool: lien.enablingTool, productId: lot.productId } };`
  Optionally fold `isCollateralPledged`/`hasLienRelease` into `neighbourSaleBlock`/`donationOutletDecision` (`src/farmbench/engine/community.ts`) so the engine gate is authoritative too, and correct the `lat.md/finance.md` sentence to match.
- **Positive regression scenario:** an unpledged lot in all three outlets returns `OK` and reduces inventory exactly by `quantity` (no behavior change).
- **Negative regression scenario:** pledge a stored lot via `pledge_collateral` for a live warehouse receipt, then call each outlet with that lot id: expect `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool` `pay_off_lien`, and **unchanged** inventory/cash/standing; after `pay_off_lien` → `release_lien`, expect `OK`.

---

## F-02 (Medium) — Operating-line draws ignore the credit rating

- **Where (exact symbols):**
  - `src/farmbench/engine/finance.ts#borrowOperatingLine` (`:274-312`): sizes the draw from `operatingLineCents + pledgedCollateralHeadroomCents(deriveCollateralFunds(state))` only (`:282-289`); no `creditRatingFromApplications` call.
  - Tool `src/farmbench/tools/registry/finance.ts` `borrow_operating_line` (`:367-484`): limit checks at `:396-431`; the only `creditRatingFromApplications(...) !== 'D'` test (`:443`) gates **optional** `consent:true`. Without consent the draw succeeds at `:434` and merely adds `COVENANT_NEW_DEBT_MARKER` (`:467`).
- **Why it matters:** the seam requires a downgrade/default to change borrowing capacity. `request_credit` denies `D` (`credit.ts#creditProductAvailable:785`, `finance-credit.ts:316-318`), but the operating line — the tool advertised throughout the registry as the cash-recovery path — still lends to a `D` farm. The rating consequence is deferrable and the draw is not capped by it.
- **Fix (exact):** in `src/farmbench/engine/finance.ts#borrowOperatingLine`, read `creditRatingFromApplications(state.programsState?.applications ?? [])` and refuse with a typed error carrying code `NO_NEW_CREDIT` when the rating is `D` (mirror `creditProductAvailable`'s reason), and optionally scale `operatingLineCents` by a rating haircut for `C`. Propagate the same code from the `borrow_operating_line` handler (catch block at `finance.ts:476-482` currently collapses everything to `INVALID_AMOUNT`). Keep the `consent:true` branch but make it a **price/limit** improvement, not the only rating gate.
- **Positive regression scenario:** an `A`/`B`-rated farm with headroom draws the full line and posts the balanced cash/operating_loan entries.
- **Negative regression scenario:** after `applyCreditRatingEvent(state, 'defaulted_loan')` drives the rating to `D`, a draw within the nominal line is refused with `NO_NEW_CREDIT` and cash/debt/inventory are unchanged; a `C` draw is capped at the reduced limit with a disclosed reason.

---

## F-03 (Medium) — `D` receives the same operating-line terms as `A`/`B`

- **Where (exact symbols):**
  - `src/farmbench/engine/lender.ts#lenderStandingBand` (`:1305-1317`): `A|B → STRONG`; **both `C` and `D` → `STABLE`**.
  - `src/farmbench/engine/lender.ts#LENDER_BAND_TERMS` (`:366-376`): `STRONG`, `STABLE` and `WATCH` are all `{ limitPct: 1, spreadPts: 0 }`; only `RESTRICTED` tightens to `{ 0.8, 1 }`.
  - `src/farmbench/engine/lender.ts#operatingLineLimit` (`:384-409`) consumes the band; `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` (`:690-702`) persists the resulting `lender_line_limit:<year>:cents` and spread.
- **Why it matters:** a default rating that does not also open a covenant breach (notably the overdraft-distress `D` from `applyOverdraftDistress`) is banded `STABLE`, which is term-identical to `STRONG`. The borrower keeps the full line limit and zero spread adder. This is exactly the prompt's caveat that `lenderStandingBand` gives C/D the same terms as A/B; it is a **live** authority because `operatingLineLimit` writes the draw ceiling, not merely a display readout. Note `lenderStandingTermFactor` (`credit.ts:902`) is reputation-based and does penalize a *loan-default* `D` via `recordLoanDefaultConsequences` → `recordDefaultReputation`, but not an overdraft-only `D`.
- **Fix (exact):** in `src/farmbench/engine/lender.ts#lenderStandingBand`, add a `D → 'RESTRICTED'` branch before the final `return 'STABLE'` (i.e. `if (input.rating === 'D') return 'RESTRICTED';` and optionally `C → 'WATCH'`), so `LENDER_BAND_TERMS` tightens the line to 80% with a +1 spread. Verify `lenderReadoutExtras` (`:1418-1454`) and `operatingLineLimit` callers pick it up without a second table.
- **Positive regression scenario:** `A`/`B` with a complete package and no breach remains `STRONG` → full limit, zero spread.
- **Negative regression scenario:** a persisted `credit_rating:D` with no open breach and complete package yields `RESTRICTED` → limit `0.8 × min(tierCap, borrowingBase)` and `spreadPts = 1`, reflected in `get_lender_status`/`get_credit_status` and in subsequent draws.

---

## F-04 (Low) — Distress fee can push cash below the bankruptcy threshold without explicit disclosure

- **Where (exact symbols):** `src/farmbench/engine/credit.ts#applyOverdraftDistress` (`:706-776`, fee `:726-742`, notice `:761-774`) and `src/farmbench/engine/scoring.ts#bankruptcyReason` (`:1788-1806`, `persistent_negative_cash` at `:1798-1804`). The fee posts at `negativeCashDays >= OVERDRAFT_DISTRESS_DAYS` (3, `credit.ts:571`) while the gate needs 5 days and `cashCents < -200000`.
- **Why it matters:** the 10,000-cent fee makes cash more negative and can move a farm across the `-200000` threshold inside the 5-day window. The notice discloses the fee and the rating downgrade but not that it accelerates the terminal gate. Postings themselves are balanced and once-per-year (confirmed resolved), so this is a disclosure/clarity issue, not a mint.
- **Fix (exact):** extend the `OVERDRAFT_DISTRESS` notice message in `src/farmbench/engine/credit.ts#applyOverdraftDistress` (`:772`) to state that the fee reduces cash and can bring the `persistent_negative_cash` gate forward; or, if product policy prefers, check `bankruptcyReason(next)` before posting and emit the fee only in the same tick the gate fires. Do not remove the balanced posting.
- **Positive regression scenario:** a solvent farm (`cashCents >= 0` or `negativeCashDays < 3`) is untouched — no fee, no notice, no rating marker.
- **Negative regression scenario:** a farm at `negativeCashDays = 3`, cash just above `-200000`, debt at the line: exactly one 10,000-cent fee posts, `cashCents` drops by 10,000, rating downgrades once, and the notice text mentions the bankruptcy-gate effect; a second Night with the same year marker posts no further fee.
