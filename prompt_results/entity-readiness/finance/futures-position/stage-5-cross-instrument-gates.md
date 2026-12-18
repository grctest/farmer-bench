# Stage 5 — Cross-instrument gates

**Stage verdict: Fully functional (instrument-scoped).** The named lien, covenant and insurance gates are live and correctly apply to *physical lot* sales; futures are cash-settled and move no bushels, so there is no futures sale outlet for those gates to gate. No futures-specific bypass or missing gate was found.

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` live at sale outlets | Pass (out of futures scope) | source-verified |
| `COVENANT_CHECK_DAY = 306` and thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ | Pass | source-verified |
| Insurance-maintained covenant input | Pass | source-verified |
| Futures cash flows not routed through a physical-lot sale outlet | Pass — no bypass | source-verified |
| Breach visibility to the agent | Pass (`COVENANT_BREACH` alert) | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action | `get_lender_status`, `get_upcoming_obligations`, `get_lender_package`; futures actions `buy_futures`/`close_position`/`deposit_futures_margin` are *not* sale actions and carry no lot id. |
| Registration / availability | Lender/finance tools and market tools each have single registry entries; `availableToolsForState` applies their normal phase/admission gates. |
| Handler / gate logic | `src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS` (lines 97–102) = `{minWorkingCapitalCents: 500_000, maxDebtToNav: 0.6, minCurrentRatio: 1.2, capexCapCents: 200_000}`; `#COVENANT_CHECK_DAY = 306` (line 105); `#CURE_WINDOW_DAYS = 7` (line 108); `checkLenderCovenants` starts at day 306 (line 1081) and `insuranceMaintained` is a covenant input (lines 462, 520, 1061); `lienSaleGuard` returns `OK`/`SALE_REQUIRES_LIEN_RELEASE` (lines 844–909). |
| Engine mutation | `covenantsNight` evaluates against `computeNav(next).total`, rolls the line, applies overdraft distress and failure counters (`finance-night.md`, "Lending and covenants"; `lending-night.ts#covenantsNight`). None of these paths writes `market.positions`. |
| Scheduler / Night caller | `createFinanceSystem` runs the covenant pass last in the fixed Night order; `createMarketSystem` runs futures expiry/mark/maintenance in its own Night block. |
| Persisted state / invariants | Lien/covenant markers live in `programsState.applications` via `covenant-markers.ts`; futures terms live in `market.positions`. No shared mutable identity, so no cross-contamination. |
| Observation / alert | `COVENANT_BREACH` alert maps to `get_lender_status` (`observe-alerts.ts`, line 4479); `get_upcoming_obligations` adds `covenant_check` at day 306 (`finance.ts`, line 275); `lienSaleStatusForLot` publishes `enablingTool` `pay_off_lien`/`release_lien` for pledged lots. |
| Ledger / NAV | Covenant breach prices a cure-by day and can default the line; it does not alter futures margin or P&L postings. Futures loss beyond margin is a payable, not a covenant-triggered fine. |
| Exact symbols | `lender.ts#COVENANT_THRESHOLDS:97`, `#COVENANT_CHECK_DAY:105`, `#lienSaleGuard:844`, `#checkLenderCovenants:1076`, `#cropPolicyActiveFor` usage `:1061`; `observe-alerts.ts:4479`; `tools/registry/finance.ts:275`. |

## Reality vs intent

- `events-markets.md` line 27 states futures are "cash-settled, never physically delivered", and `settleExpiredFutures` "moves no bushels into or out of inventory" (verified in source, lines 1993–2098). Therefore the lot-level lien gate, the insurance-maintained sale condition and the consent-to-sell covenant have no applicable futures outlet. The same conclusion applies to `get_futures_curve`/`buy_futures` (no lot id is accepted).
- The instrument *is* gated where a gate is meaningful: initial margin and exchange fee require cash (`buy_futures`, lines 1203–1217), maintenance requires a state-derived floor (`futuresMaintenanceFloorCents`), and settlement is capped by a balanced ledger posting (`futuresSettlementEntries`). These are the futures analogues of the physical-sale gates and are all live.
- A covenant breach is disclosed (`COVENANT_BREACH` alert, `covenant_check` deadline) but intentionally does not block a margin deposit or a futures close; the prompt asks that gates apply at *relevant* outlets, and none is relevant here.

No findings are opened in this stage.
