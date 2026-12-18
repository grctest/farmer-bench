# Stage 6 - Alerts

Follow `buildObservation`, the payable/deadline alerts, finance notices, credit denials and overdraft/distress
warnings to their exact next tool. Check that truncation does not drop the highest-severity cash warning and
that rejection paths preserve state.

## Metadata

| Item | Value |
| --- | --- |
| `rulesetId` | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - source-only audit |

## Surfaces in this stage

| Surface | Producer | Contents | Next tool |
| --- | --- | --- | --- |
| `Observation.cashFlow` | `observe-views.ts` 5285-5310 | 14-day horizon, `payableCents`, `overdueCents`, `runwayDays`, `critical` | n/a (data) |
| `cash_flow:payable_wall` alert | `observe-views.ts` 5311-5321 | severity `high`; shortfall message | `project_cash_flow` |
| Named deadlines | `observe-alerts.ts#namedDeadlines` 590+ | contracts, specialty, options, futures, term loans, insurance, certifications, ecosystem, lender, auctions, machinery | per row, e.g. `enroll_insurance`, `repay_term_loan`, `get_lender_status` |
| Finance notices | `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts` 4406-4532) via `noticeEnablingTool` 4562-4581 | 100+ codes | e.g. `COVENANT_WAIVER`/`COVENANT_DEFAULT`/`OPERATING_LINE_FROZEN`/`OVERDRAFT_DISTRESS`/`LIEN_RELEASED` -> `get_lender_status` |
| Credit denials | `request_credit` result (`finance-credit.ts` 358-378) | `CREDIT_DENIED`, reason, `commercialScreen`, `fsaFallbackProduct`, `enablingTool` | `creditDenialEnablingTool` (clear_supplier_hold / request_credit / file_lender_package / build_structure / get_credit_status) |
| Bankruptcy / forced window | `forcedWindowDeadline` (`scoring.ts` 1831-1878), `get_insolvency_status` | reason, haircut amount, affected ids | `sell_spot` (only meaningful before bankruptcy) |
| Prompt truncation | `providers/prompt.ts` 270-484, 660-940 | severity rank, 25-alert cap, 8-deadline floor, floor truncation | n/a |

## Trace

1. **Severity ranking.** `alertPriority` orders `critical` (0), `high` (1), `medium` (2), `low` (3), unknown
   (4) (`observe-alerts.ts` 4674-4684). Duplicate ids collapse to the highest severity (`mergeAlertsById`).
2. **Engine-side caps.** Observation notices keep 100 actionable-first rows (`MAX_OBSERVED_NOTICES`,
   `observe-views.ts`), with passive notices only filling the remainder.
3. **Prompt-side caps.** `selectPromptAlerts` re-ranks and de-duplicates; the alert trim keeps the first 25
   plus up to 8 deadline-bearing warnings and records dropped counts (`providers/prompt.ts` 701-746).
4. **Floor truncation.** When the prompt still overflows, `truncatePromptToFloor` appends a JSON block holding
   the top 8 critical alerts, ids/causes/deadlines/enabling tools of dropped critical (critical **or high**)
   alerts, critical enabling tools and the nearest deadlines (`providers/prompt.ts` 378-484).
5. **Next-tool integrity.** Every hint is validated against the live registry by
   `validateRegisteredToolReference` at publication, so a mapped code cannot point at a phantom tool.
6. **Rejection state.** Credit denials may add a commercial-denial marker (documented) but never move cash;
   over-limit borrows, failed repayments and lien refusals return the original state object.

## Findings

**LM-12 (Medium) - finance notices with no next tool.**
`MAINTENANCE_DEFERRED` (`machinery-system.ts` 2734-2745) and `UPKEEP_DEBT_ACCRUAL`
(`upkeep.ts` 418-431, `finance-upkeep.ts` 143-166) have no entry in `NOTICE_TOOL_BY_CODE` and carry no
`enablingTool` of their own; `salesAlertEnablingTool` only recognizes id prefixes such as `perennial:` or
`pond:` (`observe-alerts.ts` 4587+). The agent is told maintenance could not run or deferred debt accrued, but
not that `repair_machine`/`complete_upkeep`/`get_upkeep` is the way out. Fix: map both codes (e.g.
`MAINTENANCE_DEFERRED` -> `repair_machine` or `get_upkeep`; `UPKEEP_DEBT_ACCRUAL` -> `complete_upkeep`).
Regression: (positive) the notice carries the enabling tool and the tool resolves in the registry; (negative) a
notice without a lawful next action stays unmapped rather than pointing at a phantom.

**LM-17 (Low) - deadline surface gaps and one wrong hint.**
(a) `upcomingNamedDeadlines` in `finance.ts` 250-321 adds `line_due` and `covenant_check` only when
`state.finance.termLoans.length > 0`, although operating-line debt can exist with no term loan; it also omits
insurance sales-closing/acreage/premium deadlines that `namedDeadlines` publishes. (b) The observation's
`lender:review` deadline names `file_report` (`observe-alerts.ts` 1066-1071), which files nutrient/manure
reports, not the lender package; the correct tool is `file_lender_package`. (c) `NOTICE_TOOL_BY_CODE` maps
`SALE_REQUIRES_LIEN_RELEASE` to `release_lien` even before a payoff exists, when the guard's own next tool is
`pay_off_lien` (`lender.ts` 856-871). Fix: gate on operating-line debt, add insurance deadlines, correct the two
hints. Regression: (positive) an operating-line-only farm sees the day-275 deadline; (negative) a paid-off line
does not.

**LM-24 (Low) - the payable-wall alert is not severity-protected.**
The cash warning is `high` (`observe-views.ts` 5313-5319), so it ranks behind every `critical` alert. With more
than 25 critical/high alerts it is dropped from the prompt by the alert trim; on a day where the trimmed prompt
then fits the budget, no floor truncation runs, so the dropped warning is not re-appended. The prompt window
reports `alertsDropped`/`criticalAlertsDropped` as metadata (`providers/prompt.ts` 917-936), but the model never
sees it. Fix: give the payable-wall alert its own guaranteed slot (like the deadline floor) or promote it to
`critical` when the shortfall exceeds cash. Regression: (positive) a day with 30 critical alerts still carries
the cash warning or an explicit dropped-cash-warning marker; (negative) a solvent day adds nothing.

**LM-18 (Low) - property-tax installments post in full despite a computed shortfall, and premium deadlines
vanish after their due day.**
`propertyTaxNight` computes `paymentShortfallCents` but still credits cash for the whole installment
(`property-tax.ts` 119-155); the shortfall only seeds a failure candidate. Contrast `leaseRentNight`, which
books the uncovered portion to `accounts_payable` (`obligations-night.ts` 458-497). Separately, crop/non-crop
premium rows disappear from the wall once their due day passes even if unpaid (`obligations-night.ts` 183-218).
Fix: pay what cash plus credit covers and book the rest as an accounted liability, and keep unpaid premiums on
the wall as overdue. Regression: (positive) a 100,000c installment with 40,000c available books 60,000c to
payables and the wall shows it; (negative) a fully funded installment posts once and leaves the wall.

**Pass - rejection paths preserve state.** Checked in source: over-limit borrow (`finance.ts` 398-432),
invalid repay amount (`finance.ts` 496-503), ineligible micro (`finance.ts` 584-596), denied credit
(`finance-credit.ts` 336-378 - only the documented denial marker is added), unknown/refused collateral
(`finance-credit.ts` 816-845), lien release without payoff (`finance-credit.ts` 930-940), and insufficient-cash
payoff (`finance-credit.ts` 1066-1082) all return the original state or a documented marker-only state.
