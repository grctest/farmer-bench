# Stage 1 — Orientation

**Verdict: Fully functional.**

The eight named orientation verbs are registered, provider-visible, phase `*`
(or the ordinary interactive phases where noted) and every number they publish
is derived from persisted farm state, not from caller arguments. No orientation
tool mutates state. This stage passes Exposed / Reachable / Executed /
Observable / Effective on a source-only basis; the usual caveat applies that no
dispatcher call was run.

## Evidence matrix

| Public tool / action | Registration | Availability predicate | Handler | Engine mutation | Observation / read source | Ledger, NAV | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `get_credit_status` (`action: get_credit`) | `src/farmbench/tools/registry/finance.ts` order 27, domain `finance`, phase `*` | `availableToolsForState` → phase + `isAgentAdmitted`; no domain prerequisite | `financeToolEntries` | none | `creditRatingFromApplications` (default `B`), `commercialDenialOnRecord`, `lenderFiledDocuments`, pending disbursements, `borrowingBaseFromState` | no posting; reads `navCents` only | source-verified |
| `get_lender_status` (`action: get_lender_status`) | `src/farmbench/tools/registry/finance.ts` order 31, phase `*` | same | `financeToolEntries` | none | `covenantInputsFromState`, `covenantResults`, `operatingLineLimit`, `lenderLineLimitCents`, `lenderLineSpreadPts`, `resolveCollateralValueCents` | no posting | source-verified |
| `get_upcoming_obligations` (`action: get_obligations`) | `src/farmbench/tools/registry/finance.ts` order 26.5, phase `*`, `readOnly: true` | same | `financeToolEntries` | none | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `upcomingNamedDeadlines`, `deadlineObservation` | no posting | source-verified |
| `project_cash_flow` (`action: project_cash_flow`) | `src/farmbench/tools/registry/finance.ts` order 26.6, phase `*`, `readOnly: true` | same | `financeToolEntries` | none | `upcomingObligationItems` + `buildCashFlowReport(state.ledger)` | reads cash; no posting | source-verified |
| `get_nav_breakdown` (`action: get_nav_breakdown`) | `src/farmbench/tools/registry/observability.ts` order 6.6, domain `observe`, phase `*` | same | `getNavBreakdown` | none | `computeDetailedNav`, `forcedLiquidationBreakdown`, `reconcileNavBreakdown` | NAV read only | source-verified |
| `get_run_config` (`action: get_config`) | `src/farmbench/tools/registry/foundation.ts` order 135 through `PLACEHOLDER_TOOLS`/`invokeE2` | same; every phase | `foundationToolEntries` | none | persisted `state.runConfig` provenance | no posting | source-verified |
| `get_land_auctions` (`action: get_land_auctions`) | `src/farmbench/tools/registry/land-auctions.ts` order 106, domain `leases`, phase `*` | same | `landAuctionsToolEntries` | none | catalog auction rows merged with `state.landAuctions.lots`; engine reserve, neighbour-bid preview, window code, `daysUntilClose` | no posting | source-verified |
| `get_observation` (`action: get_observation`) | `src/farmbench/tools/registry/observe.ts` order 0, phase `*` | same | `observeToolEntries` | none | `src/farmbench/engine/observe.ts#buildObservation` over settled state | no posting | source-verified |

## What the agent can see at the opening

- Borrowing headroom: `get_credit_status` and `get_lender_status` publish the
  recorded rating, the borrowing base, the persisted line limit/spread and the
  current covenant inputs (`src/farmbench/engine/lender.ts#covenantInputsFromState`).
- Covenant windows: `get_lender_status` reports `reviewWindowOpen` from
  `lenderReviewWindowOpen(day)` (days 1–30 and from day 275) and the day-306
  re-check via the covenant results; `get_upcoming_obligations` adds named
  deadlines.
- Payable wall: `get_upcoming_obligations` and `project_cash_flow` share
  `upcomingObligationItems`, and the observation carries the same items in its
  cash-flow slice (`lat.md/finance.md#Obligations, tax, and bankruptcy`).
- Auction/lease deadlines: `get_land_auctions` publishes each lot's window,
  `isOpen`, `daysUntilClose`, engine reserve and top neighbour bid; lease
  notice/renewal days come from `get_lease_status` (stage 4).
- Water/infrastructure standing: `get_water_status`,
  `get_winterisation_status`, `get_infrastructure_status` and
  `get_power_status` (stages 5–6).
- Enabling tools: each refusal path in these groups carries an `enablingTool`
  (for example `borrow_operating_line`, `get_lender_status`,
  `file_acreage_report`).

## Defects found in this stage

None that block orientation. Two readout-quality issues are recorded under
their owning stages: the lease-notice readout (LAND-08, stage 4) and the
caller-stamped pivot uniformity (LAND-11, stage 5).

## Limits

No dispatcher probe was run, so a source-correct registry entry is not proven
to return at runtime. The `get_run_config` entry comes through the
“placeholder” foundation table, but `PLACEHOLDER_TOOL_NAMES` does not mark it
placeholder, so it is provider-visible (`lat.md/tool-plumbing.md#System tool groups`).
