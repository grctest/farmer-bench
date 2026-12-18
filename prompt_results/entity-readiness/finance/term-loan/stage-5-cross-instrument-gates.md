# Stage 5 — Cross-instrument gates (term loan)

Verdict: **Fully functional**. Claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` single authority | `lender.ts#lienSaleGuard` (`:844`) delegates to `lienSaleDecision` (`:856`) which uses `isCollateralPledged`/`hasLienPayoff`/`hasLienRelease` and returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`. `lienSaleStatusForLot` (`:893`) shares the same decision and the `LienSaleStatus` code/enabling tool. | Pass |
| Every relevant sale outlet calls the guard | Callers found in `tools/registry/structures.ts:230`, `diversification.ts:88`, `logistics.ts:1484` (lot status), `leases.ts:1059`, `markets.ts:208/:764/:1006`, `markets-tool-sell-spot.ts:233`, `manure.ts:90`, `machinery-auction.ts:192/:456`, `machinery.ts:1489`, `markets-specialty.ts:947`, `market-channels.ts:715/:766/:818/:1010`, `crop-animal-expansion.ts:679`; engine side `marketing-contracts.ts:1187`, `market-system.ts:1561`, `perennial-blocks.ts:1182/:1353`, `animal-enterprises.ts:1563`, `fishLienSaleGuard` (`lender.ts:924`). | Pass |
| Covenant day and thresholds | `LENDER_COVENANTS` seven names (`lender.ts:83-91`), `COVENANT_THRESHOLDS` 500,000¢ / 0.6 / 1.2 / 200,000¢ (`:97-102`), `COVENANT_CHECK_DAY = 306` (`:105`), seven-day cure (`:108`). `covenantResults` (`:475`) evaluates all seven; `checkLenderCovenants` (`:1076`) prices/cures/defaults. | Pass |
| Covenant inputs from state | `covenantInputsFromState` (`lender.ts:1018`) includes term-loan debt in total debt (`:1025-1034`), year-scoped `newDebtWithoutConsent` marker (`:1054`), and `cropPolicyActiveFor` for `insurance_maintained` (`:1061`). | Pass |
| Insurance-maintained gate | `cropPolicyActiveFor` (`insurance-engine.ts:36`) excludes lapsed/settled/wrong-crop policies; the covenant is evaluated in `checkLenderCovenants` (day 275 pre-check, day 306+ pricing) and disclosed via `get_lender_status.covenants` (`finance.ts:1663`). | Pass |
| Collateral headroom / lien release | `pledgedCollateralValueCents` (`credit.ts:962`) skips released ids; `recordLienRelease` (`lender.ts:794`) requires a payoff; `pay_off_lien`/`release_lien` tools (`finance-credit.ts:998/:898`) give the recovery path. | Pass |
| Memo-only default liens | `LIEN_LOCK_MODE` stays `memo_only` (`transaction-friction.ts:359-374`): unpledged lots are never blocked, explicitly pledged collateral is refused at the tool layer. | Pass |

## Complete trace

- **Public tool / action / schema**: `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `sell_structure`, `sell_product`/fish, energy export, plus `pay_off_lien`, `release_lien`, `get_lender_status`.
- **Registration and availability predicate**: sale tools live in markets/logistics/machinery/etc. domains; lien gate is an engine helper called inside their handlers, not a separate registry gate.
- **Handler / engine mutation**: each sale handler calls `lienSaleGuard`/`lienSaleStatusForLot` before removing inventory or posting cash; refusal code `SALE_REQUIRES_LIEN_RELEASE` maps to status `rejected` via `toolStatusForCode` (`registry-types.ts:434`) and is a registered code (`tool-codes.ts:388`).
- **Scheduler/Night caller**: `covenantsNight` (`lending-night.ts:149`) → `checkLenderCovenants` (`lender.ts:1076`); lien state is read at sale call time, not Night.
- **Persisted state and invariants**: `programsState.applications` pledge/payoff/release and covenant markers; `assertProgramsState`/`assertStateInvariants` validate marker year segments and cure window (`invariants-extra.ts:1965`).
- **Observation/alert**: `lenderObservation` (`observe.ts:3954`) publishes pledged ids, payoff-ready ids, released ids, `nextCovenantCheckDay`; `get_lender_status` publishes `covenants`, `covenantInputs`, `pledgedCollateral` (`finance.ts:1660-1768`).
- **Ledger/NAV settlement**: covenant waiver fee `professional_fees`/`cash` (`lender.ts:1157-1173`); NAV is lien-agnostic by design (`lat.md/scoring.md`, `scoring.ts#computeNav`), recovery priority via `fsa.ts#insolvencyRecovery`.
- **Evidence class**: **source-verified**; no runtime probe.

No finding at this stage. Note TL-C's covenant-marker asymmetry is a Night auto-draw issue traced in Stage 4, not a failure of the lien/covenant gate itself.
