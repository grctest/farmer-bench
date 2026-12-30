# Stage 7 — Observation and alerts

## Scope

Verify `get_lender_status` and `buildObservation` disclose the position, its terms, next payment/deadline, collateral status and the next enabling tool; a hidden covenant breach or margin call is agent friction.

## Complete trace

| Layer | Implementation | Evidence |
|---|---|---|
| `get_lender_status` | `finance.ts:1572`. Returns `borrowingBaseCents`, `covenantBreached`, `covenants` (name / breached / observed / threshold), `covenantInputs`, `navCents`, `reviewWindowOpen`, `package`, `filedDocuments`, `lineLimit`, `persistedLineLimitCents`, `persistedSpreadPts`, `rollover`, `standingBand`, `rating`, `whatIf`/`basis`, `recorded`, `hypothetical` (only when whatIf), `guarantee`, `termLoans`, `defaultedLoanId`, `primePct`, `rateBps`, `nextDue`, `pledgedCollateral` (id, valueCents, lienRelease, lienPayoff, pledged), `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay`, `ignoredArgs`. | `source-verified` |
| Observation slice | `buildObservation` (`observe.ts:5509`) includes `lenderObservation` (`:5444`) when there is at least one pledge, breach or defaulted term loan. The slice publishes `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `pledgedLots` (value, `warehouseReceipt`, `payoffReady`, `lienReleased`), `receiptedGrainCents`, `advanceCents`, `enforcementActive`, `nextCovenantCheckDay`, `operatingLineDueDay`, `operatingLineDaysRemaining`, `operatingLineHeadroomCents`, `enablingTool: get_lender_status` and `payoffEnablingTool: pay_off_lien`. | `source-verified` |
| Lot badge | `observe-views.ts:1602` and `observe-views-slices.ts:398` expose `pledged`, `payoffReady`, `lienReleased` and `lienTool` (`release_lien` when payoff ready, else `pay_off_lien`) on saleable-lot rows. | `source-verified` |
| Deadlines | `namedDeadlines` (`observe-alerts.ts:1298-1314`) adds `lender:review` (day 30, `file_lender_package`), `lender:line` (day 275, `get_lender_status`, only when debt exists) and `lender:covenant` (day 306, `get_lender_status`). `get_upcoming_obligations` (`finance.ts:257`) adds `line_due` and `covenant_check` when a line or debt exists. | `source-verified` |
| Alerts | `SALE_REQUIRES_LIEN_RELEASE → release_lien`; `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN`, `OVERDRAFT_DISTRESS`, `LIEN_RELEASED`, `COVENANT_BREACH → get_lender_status` (`observe-alerts.ts:5598`, `:5615-5643`). | `source-verified` |
| Hidden cure day | The breach fee step persists `lender_cure_by:<year>:313` (`lender.ts:1308`) and puts it only in the `COVENANT_WAIVER` notice message; `get_lender_status` does not return it, and neither deadline surface adds a cure deadline. After day 306 the status reports `nextCovenantCheckDay: 306` (already past) with no cure day. | `source-verified` |
| Non-finite observations | `covenantResults` (`lender.ts:509`) returns `observed: Number.POSITIVE_INFINITY` for `min_current_ratio` when current liabilities are zero, and for `max_debt_to_nav` when NAV ≤ 0. `get_lender_status` (and `get_upcoming_obligations` source data) forwards that raw into `covenants`. `JSON.stringify` turns it into `null`; `canonicalHash` throws on non-finite numbers (`core/canonical.ts:140`). | `source-verified` |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Position and terms visible | Pass | `source-verified` |
| Collateral status and next tool visible | Pass — `lienTool`, `payoffEnablingTool` | `source-verified` |
| Next covenant/payment deadline visible before it passes | Pass — review 30, line 275, covenant 306 | `source-verified` |
| Cure-day deadline visible after a breach | **Fail — LIEN-08** | `source-verified` |
| Open breach names visible in status | Partial — booleans in `covenants`; names not surfaced as a compact list | `source-verified` |
| `COVENANT_BREACH` has a live producer | **Fail — LIEN-15** (mapped only) | `source-verified` |
| Covenant observed values are JSON/audit safe | **Fail — LIEN-10** (Infinity) | `source-verified` |

## Findings in this stage

- **LIEN-08 (Medium)** — the cure deadline (313) is persisted but not published by `get_lender_status` or deadline surfaces; an agent that misses the one-off notice cannot see the default date.
- **LIEN-10 (Low)** — infinite covenant ratios reach the tool payload; serialization/audit differs by consumer.
- **LIEN-15 (Low)** — `COVENANT_BREACH` is in the alert-code map with no producer; only `COVENANT_WAIVER`/`COVENANT_DEFAULT` notices are emitted.

