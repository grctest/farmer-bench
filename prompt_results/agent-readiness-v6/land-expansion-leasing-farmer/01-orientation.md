# Stage 1 — Orientation

## Verdict

**Functional** (source-verified, current tree 2026-12-31; the pre-remediation
2026-12-28 verdict was "Partially functional", preserved below for provenance). Every orientation tool is registered,
provider-visible and phase-open (`*`), and each returns state-derived economics.
Two material observation gaps remain: `get_credit_status`/`get_lender_status`
underwrite on operating-line debt only (LAND-06), and the covenant
`no_collateral_sale_without_consent` has no writer (LAND-04). No runtime probe.

## Evidence matrix

| Gate | Tool / action | Registration & schema | Availability | Handler → read source | Observation | Evidence |
|---|---|---|---|---|---|---|
| Borrowing headroom | `get_credit_status` (`finance`) | `finance.ts:1333`, `action:'get_credit'`, `phase:'*'`, `schemaWithExtraArgs(...,{amount})` | always (agent-admitted) | reads `creditRatingFromApplications`, `borrowingBaseFromState` | returns rating, screen, pending disbursement, enabling tool | source-verified |
| Covenant windows | `get_lender_status` (`finance`) | `finance.ts:1572`, `schemaWithExtraArgs(...,{whatIf,filedDocuments})` | always | `covenantInputsFromState`, `covenantResults`, `openCovenantBreaches`, `operatingLineRollover` | breached covenants, band, tier cap, rollover day | source-verified |
| Payable wall | `get_upcoming_obligations` (`finance`) | `finance.ts:1192`, `readOnly:true`, schema `{horizonDays,horizon_days,dry_run}` | always | `upcomingObligationItems`, `upcomingNamedDeadlines`, `deadlineObservation` | obligations, deadlines, FSA window, coop exposure | source-verified |
| Cash projection | `project_cash_flow` (`finance`) | `finance.ts:1258` | always | projects scheduled/known flows | horizon cash + enabling tools | source-verified |
| NAV view | `get_nav_breakdown` (`observe`) | `observability.ts:1591`, `phase:'*'`, paging schema | always | `computeDetailedNav` + `forcedLiquidationBreakdown` | holding/forced basis, reconciliation | source-verified |
| Run config | `get_run_config` (`runner`) | `foundation.ts:216` | always | reports difficulty/observability provenance | config provenance | source-verified |
| Auction deadlines | `get_land_auctions` (`leases`) | `land-auctions.ts` order 106 | always | `engineReserveCentsPerAcre`, `rentAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `auctionWindowCode` | lots, reserve, neighbour bid, `daysUntilOpen`/`daysUntilClose`, `windowCode` | source-verified |
| Global state | `get_observation` (`observe`) | `observe.ts:328` | always | `buildObservation` | alerts, notices, deadlines, enabling tools | source-verified |

## Trace

- `get_land_auctions` derives the reserve from the same engine helpers
  (`engineReserveCentsPerAcre`, `rentAuctionReserveCentsPerAcre`) that
  `bid_on_land_auction` enforces (`land-auctions.ts` orders 106/107), so the
  advertised reserve and the bid gate share one authority.
- `get_lender_status` reports `covenantResults` and `operatingLineRollover`; the
  status is state-derived (no caller overrides outside `whatIf:true`).
- `get_upcoming_obligations` includes lease rent, term-loan balances, property-tax
  installments and named deadlines (`upcomingObligationItems`, `upcomingNamedDeadlines`).
- All of these tools are in `TOOL_REGISTRY` via `leasesToolEntries`, `financeToolEntries`,
  `observabilityToolEntries` and `foundationToolEntries`, admitted by
  `isAgentAdmitted` (`registry.ts:1000`) since `placeholder !== true`.

## Gaps

- **LAND-04** — `get_lender_status` can never report the
  `no_collateral_sale_without_consent` covenant as breached: no code writes
  `COVENANT_COLLATERAL_SALE_MARKER`.
- **LAND-06** — the commercial underwriting screen in `get_credit_status`
  (duplicated in `request_credit`) computes `debtToAsset` from
  `state.finance.debtCents` (operating line only) and `dscr = cashCents / navCents`;
  term-loan debt (including land mortgages) is invisible to the screen.
- No observation of the exact `leaseNoticeRequiredDay` or renegotiation cap exists
  because no cap exists (see LAND-02).
- Runtime probe: not performed.

> Implementation status (2026-12-31): every finding raised in this stage is remediated and verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
