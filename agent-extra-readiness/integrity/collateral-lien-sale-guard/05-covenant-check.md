# Stage 5 — Covenant check

## Question

Does `checkLenderCovenants` evaluate breaches on live state and NAV during the season?

## Intended contract (docs)

`lat.md/finance.md#Lender covenants and collateral:25-29` says `checkLenderCovenants` evaluates the published covenant set. `lat.md/finance-night.md#Lending and covenants:31-35` says the Night lending pass checks lender terms. `src/farmbench/engine/finance/lending-night.ts#covenantsNight:115-150` calls `checkLenderCovenants(state, clock, computeNav(state).total)` at line 120, and `src/farmbench/engine/finance-system.ts:117-119` runs `interestAccrualNight → settlementSweepsNight → covenantsNight` every Night.

## What works

- The check runs on **live state and live NAV**: `covenantsNight` passes `computeNav(state).total` from the same Night's state. `covenantInputsFromState` (`lender.ts:575-603`) reads `finance.cashCents`, `finance.debtCents`, ledger account balances, `programsState.funds.capex_cents`, and `state.insurance.policies` directly.
- The day-1 `--seed 1` `get_lender_status` probe showed a real breach: `insurance_maintained` observed `0`, threshold `1`, `breached: true`, because the opening farm has `insurancePolicies: 0`. This is evaluated from state, not a hardcoded notice.
- All seven `covenantResults` rows are computed and surfaced; the season probe at day 307 still reported `insurance_maintained` breached on live state.
- `checkLenderCovenants` is wired into the canonical Night pipeline, so it is reachable in any 365-day `farmbench run`, not just in a harness.

## What is broken or missing for an AI agent

- **Checking is silently gated on a filed lender package.** `src/farmbench/engine/lender.ts:617-619` returns `state` unchanged when `clock.day < 306` or when `lenderFiledDocuments(applications).length === 0`. The A/B season probe shows both arms with `covenantBreached: true`, but only the filed arm has `covenant_waiver:0`, `covenant_breach_open:0:insurance_maintained`, a `COVENANT_WAIVER` notice, and `standingBand: RESTRICTED`. Without a package the breach is advisory-only.
- **Three covenants can never evaluate true.** `capexCents` comes from `funds['capex_cents']`, `newDebtWithoutConsent` from `applications.includes('new_debt_without_consent')`, and `collateralSoldWithoutConsent` from `applications.includes('collateral_sold_without_consent')` (`lender.ts:596-601`). A repository-wide search found **no writer** for any of these three keys; probes at day 1 and day 307 always report `0`/`false`. `capex_cap`, `no_new_debt`, and `no_collateral_sale_without_consent` are dead rows in the published `LENDER_COVENANTS` set (`:54-62`).
- The check only fires on/after `COVENANT_CHECK_DAY = 306` (`:76`), so ~84% of the season has no enforcement even for reachable covenants. That is the documented design, but nothing in the observation or status tells the agent the date.

## Fix

1. Add `enforcementActive` and `nextCovenantCheckDay` to `get_lender_status` and `buildObservation` (Stage 1 fix) so an agent knows whether a reported breach has consequences.
2. Write the three dead markers from the handlers that create the underlying facts: `capex_cents` from capital purchases, `new_debt_without_consent` from `borrow_operating_line`/`request_credit` when no consent is recorded, and `collateral_sold_without_consent` from the unguarded sale paths — or remove those covenants from `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, and `lat.md/finance.md`.
3. Keep the day-306 gate but emit a one-time `COVENANT_REVIEW_UPCOMING` notice around day 300 when breaches are already live.

## Evidence citations

`src/farmbench/engine/finance/lending-night.ts#covenantsNight:115-150` (line 120); `src/farmbench/engine/finance-system.ts:117-119`; `src/farmbench/engine/lender.ts#checkLenderCovenants:612-727`, `#covenantInputsFromState:575-603`, `#covenantResults:264-321`, `#LENDER_COVENANTS:54-62`, `#COVENANT_CHECK_DAY:76`; `--seed 1` probe fields `status.covenants`, `seasonNoDocs.applications`, `seasonWithDocs.applications`, `insurancePolicies: 0`.
