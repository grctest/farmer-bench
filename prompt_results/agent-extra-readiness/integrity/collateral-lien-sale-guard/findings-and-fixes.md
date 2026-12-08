# Findings and fixes - collateral lien sale guard

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Summary: **1 Medium, 2 Low**. Enhancement pass: **2 Medium, 2 Low** (F14-2 scope corrected; NEW-01 added).

---

## F14-1 - Permanent collateral-sale marker makes a refused sale a forever covenant breach

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER` (`:939`), `src/farmbench/engine/lender.ts#covenantInputsFromState` (`:957-959`), `src/farmbench/engine/lender.ts#checkLenderCovenants` (`:985-999`, `:1051-1056`)
- **Live-caller chain**: a blocked sale in `markets.ts:699-705` calls `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` -> `covenantInputsFromState` reads `applications.includes(...)` -> `checkLenderCovenants` (Night, day >= 306) sees `no_collateral_sale_without_consent` breached -> posts `WAIVER_REQUEST_FEE_CENTS * breaches` to cash and adds `BREACH_RATE_STEP_UP_PTS` to `lender_spread_step_up_pts` -> `interestAccrualNight` raises the line rate (`src/farmbench/engine/finance/lending-night.ts:79-98`).
- **Why**: the sale was **refused** - nothing was sold - yet the attempt is recorded as if a sale happened. The marker is never removed: `checkLenderCovenants` filters only `COVENANT_BREACH_PREFIX` (`:985-987`), not the marker, and `withCovenantMarker` is append-only (`credit.ts:943-956`). So `breaches.length` can never return to zero while the covenant test includes this input, which also makes the step-up reset branch (`:988-999`) unreachable. Consequence: recurring annual waiver fees and a monotonically growing spread after a single refused attempt, even if the lien is later released.
- **Re-verified**: `src/farmbench/engine/lender.ts:957-959` (input read), `:985-987` (only breach markers filtered), `:988-999` (reset branch), `:1051-1056` (step-up write); `src/farmbench/engine/credit.ts:939-956` (append-only marker); `src/farmbench/tools/registry/finance-credit.ts:863-949` and `:955-1065` (`release_lien`/`pay_off_lien` never strip it) (source-verified).
- **Scope correction (enhancement)**: the same permanent marker also blocks consent for new debt - `publishedConditionsMet` requires `!applications.includes('collateral_sold_without_consent')` (`src/farmbench/tools/registry/finance.ts:396`), and a borrowing without consent then writes `new_debt_without_consent` (`finance.ts:415`). One refused sale therefore permanently blocks consented borrowing and permanently breaches two covenants. Severity stays Medium.
- **Exact fix**: in `release_lien` (and `pay_off_lien` once settled) strip the marker from `applications`, or make it year-scoped by storing `${COVENANT_COLLATERAL_SALE_MARKER}:${yearIndex}` and reading only the current year. Additionally, only record the marker when a sale actually occurred without consent (the guard currently records it on a refused attempt); if the intent is "attempt", document it and clear it on cure.
- **Improved fix**: prefer keying the marker by collateral id and year (`collateral_sold_without_consent:<collateralId>:<yearIndex>`) over clearing it globally in `release_lien`: with several pledged ids, releasing one lien must not erase the breach caused by another. Regression: pledge A and B, refused sale on A, release B - A's covenant input must stay true and B's must be false.
- **Regression scenario (positive)**: pledge a machine, attempt `sell_machine`, assert blocked; run `covenantsNight` on day 306 and assert a waiver fee was posted and the step-up is non-zero; call `release_lien`, then assert `covenantInputsFromState(...).collateralSoldWithoutConsent === false` and that a clean record resets the step-up to 0.
- **Regression scenario (negative)**: with no blocked sale, run `covenantsNight` and assert no `Covenant waiver request` ledger entry and `lender_spread_step_up_pts === 0`.

---

## F14-2 (Low, scope corrected) - Only some guarded outlets record the covenant-collateral marker

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/market-channels.ts:742-758` (no marker) vs `src/farmbench/tools/registry/markets.ts:699-705` (marker)
- **Live-caller chain**: `lienSaleGuard` refusal in `market-channels` returns `SALE_REQUIRES_LIEN_RELEASE` without `withCovenantMarker`; the same refusal in `markets` records it.
- **Why**: the covenant input depends on which market tool the agent used, so an identical blocked sale has different downstream consequences. `manure.ts`, `diversification.ts`, `machinery-auction.ts` and `markets-tool-sell-spot.ts` also omit it.
- **Corrected scope (enhancement)**: the omission is broader than the four outlets above. Also refusing without the marker: `src/farmbench/tools/registry/markets.ts:929` (`sell_product`, while `:701` records it in the same file), `src/farmbench/engine/marketing-contracts.ts:1129`, `src/farmbench/engine/market-system.ts:1425` (Night sale pass), `src/farmbench/engine/perennial-blocks.ts:1058`, and `src/farmbench/tools/registry/crop-animal-expansion.ts:674` (`fishLienSaleGuard`) (source-verified by grep of `withCovenantMarker`). Only `markets.ts:701`, `structures.ts:182`, `logistics.ts:1454`, `machinery.ts:1477`, `leases.ts:1014` and `markets-specialty.ts:957` record it.
- **Re-verified**: `src/farmbench/tools/registry/market-channels.ts:742-758` returns `SALE_REQUIRES_LIEN_RELEASE` with no `withCovenantMarker` (source-verified).
- **Exact fix**: route every refusal through one helper, e.g. `blockedLienSale(state, lien, data)` that applies `withCovenantMarker` consistently, or remove the marker write from all outlets and derive the covenant input from an actual sale-without-consent event.
- **Regression scenario (positive)**: attempt the same pledged-lot sale through `market-channels` and through `markets` and assert the resulting `programsState.applications` are equal.
- **Regression scenario (negative)**: an allowed sale leaves no marker in either outlet.

---

## F14-3 - Lien enforcement is tool-layer only (`LIEN_LOCK_MODE = memo_only`)

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/transaction-friction.ts:370-388` (`LIEN_LOCK_MODE`)
- **Live-caller chain**: documented in `lat.md/engine-support.md:65`; the engine has no hard lock, so a new sale path that forgets `lienSaleGuard` would silently sell pledged collateral.
- **Why**: correctness depends on every outlet calling the guard. The inspected set does, but this is a structural invariant enforced by convention, not by the engine.
- **Re-verified**: `src/farmbench/engine/transaction-friction.ts:376` (`LIEN_LOCK_MODE = 'memo_only'`), `:379-390` (`describeLienLock` reports `enforced: false`) (source-verified).
- **Exact fix**: keep the tool-layer guard, and add a state invariant (or a dev-mode assertion) that a sold/removed asset id is not in the pledge set without a release; or move the lock into the inventory/asset mutation primitive so it cannot be bypassed.
- **Regression scenario (positive)**: a test that removes a pledged lot through a low-level mutation without release should fail the new invariant.
- **Regression scenario (negative)**: a released lot can be removed normally.

---

## New findings (enhancement pass)

## NEW-01 - Permanent `new_debt_without_consent` marker and permanent consent key make the debt covenant one-shot

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/credit.ts:937` (`COVENANT_NEW_DEBT_MARKER`), `src/farmbench/engine/lender.ts:953` (input read), `src/farmbench/tools/registry/finance.ts:387-415` (`borrow_operating_line` consent path)
- **Live-caller chain**: `borrow_operating_line` -> `consentGranted = consentRequested && publishedConditionsMet` (`finance.ts:397`) -> when not consented, `withCovenantMarker(borrowed, COVENANT_NEW_DEBT_MARKER)` (`:415`) -> `covenantInputsFromState` sets `newDebtWithoutConsent` (`lender.ts:953`) -> `checkLenderCovenants` charges `WAIVER_REQUEST_FEE_CENTS` and adds `BREACH_RATE_STEP_UP_PTS` every year (`lender.ts:1000-1056`) -> `interestAccrualNight` reads the step-up (`lending-night.ts:79-98`).
- **Why**: nothing ever removes `new_debt_without_consent` (grep finds only the write at `finance.ts:415` and the read at `lender.ts:953`), so one unconsented borrowing breaches `no_new_debt` for the rest of the run and keeps the step-up from resetting. Because consent requires `publishedConditionsMet`, which itself requires no open breaches and no collateral-sale marker (`finance.ts:389-396`), the marker is self-reinforcing: once set, consent can never be granted. Conversely `lender_consent:new_debt` is also permanent (`:387`, `:399-402`), so once granted, later borrowings skip the published conditions entirely for the rest of the run. This is the same class as F14-1 but a distinct marker and tool path.
- **Fix**: year-scope both keys (`new_debt_without_consent:<yearIndex>`, `lender_consent:new_debt:<yearIndex>`), or clear the negative marker when the borrowing is repaid and require consent per borrowing. Do not clear the collateral marker in the same change (see F14-1).
- **Regression scenario (positive)**: borrow without consent in year 0 and repay the line; in year 1 assert `covenantInputsFromState(...).newDebtWithoutConsent === false`, no second waiver fee, and that a consented borrowing is possible again.
- **Regression scenario (negative)**: an unconsented borrow in the current year still breaches and is charged exactly once; a consented borrow in a later year re-checks the conditions instead of inheriting the old consent key.

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F14-1 | Medium | Confirmed; scope extended (also blocks new-debt consent); fix improved (key by collateral id + year) |
| F14-2 | Low | Corrected (incomplete outlet list; engine-level omissions added) |
| F14-3 | Low | Confirmed |
| NEW-01 | - | New Medium: permanent new-debt covenant marker and permanent consent key |

Counts: 2 confirmed / 1 corrected / 0 invalidated / 1 new. Runtime not re-probed.
