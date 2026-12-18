# Stage 9 — Profit, invariants and repeatability

Verdict: **Not verifiable** economically (no authorized fixed-seed probe); **Fully functional** on the source-level invariant/NAV mechanics that can be checked statically.

Persona: seed `1`, standard ruleset/opening, 365-day / 1,460-tick horizon. **Runtime was not re-probed** (no test commands, no dispatcher probe). All claims below are source-verified or historical.

## What the design says

`lat.md/scoring.md#NAV and outcomes`: scoring is intentionally lien-agnostic (LC-16); pledged assets carry the same value in both NAV bases; a pledged stored lot is measured once; liens change recovery priority through `fsa.ts#insolvencyRecovery` in `terminalSettlementPayout`. `lat.md/invariants.md`: ledger cash equals `finance.cashCents`; `assertStateInvariants` runs on every tick and persisted read.

## Cash-flow reconciliation (source-level)

For one collateral cycle the only posted money movements are:

1. `borrow_operating_line` draw — `finance.ts:434` → `engine/finance.ts#borrowOperatingLine` → balanced ledger debit `cash`/credit `operating_loan`; `cashCents` reconciled from ledger.
2. `pay_off_lien` — `finance-credit.ts:1083–1100`: debit `operating_loan`, credit `cash` for `accountBalanceCents('operating_loan')`, then `syncDebt(state, remainingDebtCents)`. No interest or term loan is paid here (`:1039–1046`), so NAV cannot diverge from the ledger.
3. Covenant waiver fee — `lender.ts:1157–1181`: debit `professional_fees`, credit `cash`, once per breach set; `waiverFeeCents = 25,000 × breaches` (`#covenantRemedy:546`).
4. Pledge/release themselves post nothing (`finance-credit.ts:858–891`, `:957–991` are marker-only).

All postings use integer cents and `ledger.ts#postLedgerEntry:150` rejects unbalanced entries; `assertStateInvariants` (`invariants.ts:127`) and `state/index.ts` reconcile `cashCents` with the ledger on every tick (`tick.ts:117`).

## Invariants and NAV (source-verified)

- `scoring.ts#computeNav:1032` reads ledger balances; pledged inventory is not double-counted: `credit.ts#pledgedCollateralValueCents:962` only raises operating-line headroom at 60% (`COLLATERAL_ADVANCE_PCT = 60`), and `lender.ts#deriveCollateralFunds:773` rebuilds `collateral_value:` keys from live, un-released pledges.
- `eligibleCollateralFromState:238` requires a warehouse receipt for stored-lot collateral (`hasWarehouseReceipt:169`), so an un-receipted lot contributes zero — verified source-level, no arithmetic needed.
- Covenants are checked against `computeNav(state).total` at Night (`lending-night.ts:165`, `finance.ts:1524`); `navCents` is floored at 0 on exception (`finance.ts:1523–1527`).
- Deadline reachability (source-derived arithmetic): day 275 (line due), day 306 (covenant check), day 313 (`306 + 7` cure-by) all lie inside the 365-day horizon — no impossibility. The 4-phase clock (`PHASES_PER_DAY = 4`, 1,460 ticks) advances through `tick.ts#runTick:83` and `systems.ts#createSystems:205`.
- Persistence: markers live in `programsState.applications` (`collateral_pledge:`, `lien_release:`, `lender_payoff:`, `warehouse_receipt:`, `covenant_*`, `lender_cure_by:`), funds in `programsState.funds`; `invariants-extra.ts#assertProgramsState:1966` validates marker shape/year, `invariants-standing-reload.ts:12` pins standing keys across snapshot round-trip.
- Year boundary: covenant markers are year-scoped (`covenant-markers.ts#covenantMarkerKey:35`), breach lists are filtered by year (`lender.ts:1085–1097`), and `recordLienRelease` clears stale collateral-sale markers (`lender.ts:807–811`) — so a clean year after payoff is structurally supported.

## Repeatability (source-level)

- Idempotent writers make a replay safe: `recordCollateralPledge` (`637`), `recordLienPayoff` (`697`), `recordLienRelease` (`794`), `pay_off_lien` `alreadyPaid` (`1028`), `recordWarehouseReceipt` (`178`).
- A second-season path is structurally supported because markers carry year segments and rating/reputation persist in `state.reputation.counterparties`. **Not re-probed**: no second fixed-seed run was executed; persistence across an actual tick/year boundary is asserted from invariant code, not observed.

## Economic result

**Not verifiable from source alone.** No authorized fixed-seed dispatcher probe was run and no tests were executed. The committed reference-year artifact (`docs/reference/scripted-year-baseline.json`, seed 3, three attempts `profitable: false` per `lat.md/scoring.md#NAV and counterfactual evidence`) is a dated committed artifact, not proof that today's source produces the same profitability, and it does not isolate the collateral instrument. Generic reference profitability cannot establish entity profitability. Neither technical support nor economic viability is claimed as runtime-probed.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Collateral/lien postings are balanced, integer-cent, once-only | `ledger.ts#postLedgerEntry:150`; `finance-credit.ts:1083`; `lender.ts:1157` | source-verified | pass |
| No NAV double count for pledged lots | `scoring.ts#computeNav:1032`; `credit.ts#pledgedCollateralValueCents:962`; `lender.ts#deriveCollateralFunds:773` | source-verified | pass |
| Invariants run on each tick | `tick.ts#runTick:83,117`; `invariants.ts#assertStateInvariants:127` | source-verified | pass |
| Deadlines are within horizon | `lender.ts:51,105,108,546` (275/306/313 ≤ 365) | source-verified | pass |
| Second-year persistence structurally supported | `covenant-markers.ts#covenantMarkerKey:35`; `reputation.ts` persistence | source-verified | pass |
| 365-day fixed-seed run reaches terminal state without harness faults | — | not re-probed | not verifiable |

## Findings in this stage

None that are source-verifiable; economic viability remains **Not verifiable** by design of this audit.
