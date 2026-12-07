# Findings and fixes - collateral lien sale guard

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Summary: **1 Medium, 2 Low**.

---

## F14-1 - Permanent collateral-sale marker makes a refused sale a forever covenant breach

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER` (`:939`), `src/farmbench/engine/lender.ts#covenantInputsFromState` (`:957-959`), `src/farmbench/engine/lender.ts#checkLenderCovenants` (`:985-999`, `:1051-1056`)
- **Live-caller chain**: a blocked sale in `markets.ts:699-705` calls `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` -> `covenantInputsFromState` reads `applications.includes(...)` -> `checkLenderCovenants` (Night, day >= 306) sees `no_collateral_sale_without_consent` breached -> posts `WAIVER_REQUEST_FEE_CENTS * breaches` to cash and adds `BREACH_RATE_STEP_UP_PTS` to `lender_spread_step_up_pts` -> `interestAccrualNight` raises the line rate (`src/farmbench/engine/finance/lending-night.ts:79-98`).
- **Why**: the sale was **refused** - nothing was sold - yet the attempt is recorded as if a sale happened. The marker is never removed: `checkLenderCovenants` filters only `COVENANT_BREACH_PREFIX` (`:985-987`), not the marker, and `withCovenantMarker` is append-only (`credit.ts:943-956`). So `breaches.length` can never return to zero while the covenant test includes this input, which also makes the step-up reset branch (`:988-999`) unreachable. Consequence: recurring annual waiver fees and a monotonically growing spread after a single refused attempt, even if the lien is later released.
- **Exact fix**: in `release_lien` (and `pay_off_lien` once settled) strip the marker from `applications`, or make it year-scoped by storing `${COVENANT_COLLATERAL_SALE_MARKER}:${yearIndex}` and reading only the current year. Additionally, only record the marker when a sale actually occurred without consent (the guard currently records it on a refused attempt); if the intent is "attempt", document it and clear it on cure.
- **Regression scenario (positive)**: pledge a machine, attempt `sell_machine`, assert blocked; run `covenantsNight` on day 306 and assert a waiver fee was posted and the step-up is non-zero; call `release_lien`, then assert `covenantInputsFromState(...).collateralSoldWithoutConsent === false` and that a clean record resets the step-up to 0.
- **Regression scenario (negative)**: with no blocked sale, run `covenantsNight` and assert no `Covenant waiver request` ledger entry and `lender_spread_step_up_pts === 0`.

---

## F14-2 - Only some guarded outlets record the covenant-collateral marker

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/market-channels.ts:742-758` (no marker) vs `src/farmbench/tools/registry/markets.ts:699-705` (marker)
- **Live-caller chain**: `lienSaleGuard` refusal in `market-channels` returns `SALE_REQUIRES_LIEN_RELEASE` without `withCovenantMarker`; the same refusal in `markets` records it.
- **Why**: the covenant input depends on which market tool the agent used, so an identical blocked sale has different downstream consequences. `manure.ts`, `diversification.ts`, `machinery-auction.ts` and `markets-tool-sell-spot.ts` also omit it.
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
- **Exact fix**: keep the tool-layer guard, and add a state invariant (or a dev-mode assertion) that a sold/removed asset id is not in the pledge set without a release; or move the lock into the inventory/asset mutation primitive so it cannot be bypassed.
- **Regression scenario (positive)**: a test that removes a pledged lot through a low-level mutation without release should fail the new invariant.
- **Regression scenario (negative)**: a released lot can be removed normally.
