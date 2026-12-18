# Stage 5 — Cross-instrument gates

**Stage verdict: Partially functional.** Lien release is enforced at every forward delivery lot and across the consumed-lot sale outlets; covenant thresholds/day and insurance-maintained inputs are live in the Night lender pass. There is no direct covenant/insurance gate on contract signing, consistent with the design docs (breach is priced/remedied rather than blocking a sale), but the buyer-capacity gate at signing is caller-forged (FWD-2026-02).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` gate forward delivery lots | `marketing-contracts.ts#settleDueForwardContracts:1186-1194`; `lender.ts#lienSaleGuard`, `#pledgedSaleAllowed` | source-verified | present |
| One lien decision shared by lot badge, guard and refusal | `lender.ts#lienSaleStatusForLot`, `#lienSaleDecision` | source-verified | present |
| Consumer sale outlets ask the same guard | `registry/markets.ts:208,764,1006`, `markets-tool-sell-spot.ts:233`, `markets-specialty.ts:947`, `structures.ts:230`, `manure.ts:90`, `machinery.ts:1489`, `machinery-auction.ts`, `logistics.ts`, `leases.ts` | source-verified | present |
| Covenant thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ and day 306 | `lender.ts#COVENANT_THRESHOLDS:97-102`, `#COVENANT_CHECK_DAY:105` | source-verified | present |
| Covenants run Night with NAV, 7-day cure and default promotion | `finance/lending-night.ts#covenantsNight:149-181` ← `finance-system.ts:192`; `lender.ts#checkLenderCovenants`, `#covenantRemedy` | source-verified | present |
| `insuranceMaintained` is a covenant input | `lender.ts#covenantInputsFromState:1061` → `insurance-engine.ts#cropPolicyActiveFor` | source-verified | present |
| `COVENANT_CHECK_DAY` is observable with enabling tool | `registry/finance.ts:275`, `observe.ts:3996`, `observe-alerts.ts:1061-1085` | source-verified | present |
| Signing checks a published capacity gate | caller `capacityBu` only | source-verified | **fails** → FWD-2026-02 |

## Complete trace

- **Public tool / action / schema.** Gate-facing tools: `get_lender_status` (deadlines/covenants/lien status), `record_collateral_pledge`/`release_lien`/`pay_off_lien` (`finance-credit.ts#creditAliasInvoke`), `sign_marketing_contract`, `sell_spot`, `settle_elevator`, `settle_specialty_contract`, `schedule_delivery`, `haul_load`. `SALE_REQUIRES_LIEN_RELEASE` is registered in `core/errors.ts` and `tools/tool-codes.ts`, and `enabling-tool-integrity` maps it to `release_lien`.
- **Registration / availability.** Lien tools are in `finance-credit.ts#financeCreditToolEntries`; sale tools are in `marketsToolEntries`, `markets-specialty.ts`, `logistics.ts`, etc. All single registrations; `availableToolsForState` applies phase/domain prerequisites.
- **Dispatcher boundary.** `validateToolArgs` applies the market/finance domain schema; `normalizeToolArgKeys`; `invokeToolCore`. `registry/finance.ts:275` adds a `covenant_check` obligation due at `COVENANT_CHECK_DAY` with `get_lender_status`.
- **Handler.** For each candidate lot in `settleDueForwardContracts`, the engine calls `lienSaleGuard(next.programsState?.applications ?? [], lot.id)`; a blocked lot is skipped, counted in `lienBlockedQuantity`, and the notice names `pay_off_lien` as enabling tool. `signForwardContract` separately checks `buyerDefaultKey` blacklist and `capacityBu`/moisture.
- **Engine mutation.** No pledge/release state is written by the forward path; released pledges are recorded by `credit.ts`/`lender.ts` into `programsState.applications`. Covenant breach/cure/default markers are written by `checkLenderCovenants`; `covenantsNight` rolls the line and promotes the failure candidate when cash < −200,000c and debt reaches the operating line.
- **Scheduler / Night caller.** `finance-system.ts#createFinanceSystem` runs `covenantsNight` in the hard-coded Night order (line 192); `market-system.ts#createMarketSystem` runs the lien-aware delivery pass each phase.
- **Persisted state / invariants.** `programsState.applications` pledge/payoff/release and covenant markers; `state.finance` debt/cash; `state.clock`; `state.invariants-extra.ts#assertProgramsState` bounds marker year segments and the cure window; `state/invariants.ts:1752-1854` validates contract rows.
- **Observation / alert.** `lienSaleStatusForLot` returns `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code` and `enablingTool`; `get_lender_status` publishes covenant state and `nextCovenantCheckDay`; `observe-alerts.ts:4435` maps `SALE_REQUIRES_LIEN_RELEASE → release_lien`.
- **Ledger / NAV settlement.** A blocked lot is not sold, so no cash/inventory moves; the shortfall buyback still posts through `payOrAccrue`. Covenant fees/defaults post through the lender Night passes. `computeNav` is lien-agnostic by design (scoring.md, LC-16).
- **Economics.** Liens change recovery priority in `fsa.ts#insolvencyRecovery` at terminal settlement, not holding NAV; covenant thresholds are fixed cents/ratios from `COVENANT_THRESHOLDS`.

## Findings

- FWD-2026-02 (High): `capacityBu` gate is caller-supplied at signing; the catalog's `daily_capacity_units` is available but unused.
- FWD-2026-06 (Medium): the buyback "lien" written on shortfall is not consulted by `lienSaleGuard`, so the notice's claim of liened sales is false.

## Resolved since prior audit

- The prior "covenant/lien gates present" verification holds: `lienSaleGuard` is called in the delivery loop and at each sale outlet, `COVENANT_CHECK_DAY = 306` and all four thresholds match the prompt, and the ledger remains balanced. No new resolution to report.
