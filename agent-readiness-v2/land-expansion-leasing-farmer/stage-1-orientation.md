# Stage 1 — Orientation

Seed-1 opening, NAV and payable wall, auction/lease deadline visibility, tool
discovery, and the reproducible 365-day driver result. Design intent lives in
`lat.md/state-model.md#Opening scenarios`, `lat.md/scoring.md#NAV and outcomes`,
`lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/tools`,
`lat.md/tool-catalog.md` and `lat.md/simulation.md`.

## Intended behavior

- Opening scenarios are explicit and deterministic
  (`lat.md/state-model.md#Opening scenarios`;
  `src/farmbench/engine/state/opening-scenarios.ts#loadOpeningScenario`,
  `#buildOpeningState`).
- NAV is the single source of truth, carries both holding and forced-liquidation
  bases, and `get_nav_breakdown` decomposes it
  (`lat.md/scoring.md#NAV and outcomes`; `src/farmbench/engine/scoring.ts#scoreFarmRun`,
  `#computeDetailedNav`, `#assertNavBreakdownReconciles`).
- `get_upcoming_obligations` and `project_cash_flow` aggregate scheduled
  payables into a horizon-sorted wall, also folded into `Observation.cashFlow`
  (`lat.md/finance.md#Obligations, tax, and bankruptcy`;
  `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`,
  `src/farmbench/engine/observe.ts#buildObservation`).
- Deadlines (including leases) surface in time to act; observations carry up to
  four labelled profit opportunities (`lat.md/tools#Observations`,
  `lat.md/agent-readiness#Adaptive strategy-switching farmer`;
  `src/farmbench/engine/observe.ts#namedDeadlines`).

## What works now (verified, seed 1)

- `get_run_config` → `{configId:'standard'}`, `get_nav_breakdown` → `totalCents:
  27,486,000` with a full component list, `get_upcoming_obligations
  {horizonDays:365}` → the starting `home_place_40` lease installments totalling
  1,350,000¢, and `project_cash_flow` → a real `buildCashFlowReport` view. All are
  ungated from day 1.
- The opening has one 40-acre leased base field and 10,000,000¢ working capital
  (`src/farmbench/engine/scenario.ts#buildStartingState`).
- **FIXED since v1 — state-derived capacity:** seed-1 `get_action_capacity`
  reports `machines: 10`, `schedulableMachines: 10`, derived from the delivered
  serviceable fleet by `capacityResourcesForState`
  (`src/farmbench/engine/scheduler/capacity.ts:49-69`), not the old hard-coded
  `DEFAULT_CAPACITY_RESOURCES.machines = 1` (`:34-38`).
- **FIXED since v1 — lease deadlines in briefing:** `namedDeadlines`
  pushes `lease_notice` and `lease_renewal` deadlines for every active agreement
  (`src/farmbench/engine/observe.ts:1365-1381`); observation also publishes up to
  four labelled opportunities with `tool`/`label`/`requires`
  (`src/farmbench/engine/observe.ts:841`;
  `lat.md/tools#Observations`).
- `get_land_auctions` lists catalog lots with `opensDay`/`closesDay`
  (sale days 120–135, rent days 250–265 on seed 1), and bidding before opening is
  rejected with `AUCTION_NOT_OPEN`
  (`src/farmbench/tools/registry/land-auctions.ts:81,173`).

## What is broken or missing now

- **`get_credit_status` / `get_lender_status` are still argument calculators
  (High, LE-01).** `get_credit_status` defaults `rating='B'`, `amountCents=0`,
  `product='government_direct'` and calls `creditDecision` purely from tool args
  (`src/farmbench/tools/registry/finance.ts:846-868`, esp. `:853-863`). Seed-1
  `get_credit_status {}` returns `approved:false, reason:'COMMERCIAL_DENIAL_REQUIRED'`
  regardless of state. `get_lender_status` computes borrowing base, covenant
  breach, package status, review window and line limit entirely from supplied
  arguments (`:875-932`); only `termLoans`/`defaultedLoanId` come from state
  (`:945-952`). With `{}` it reports a fictional `package.complete:false`,
  `standingBand:'WATCH'`, `reviewWindowOpen:true` and `borrowingBaseCents:0`.
- **Auction deadlines are still absent from the briefing (High, LE-07).**
  `namedDeadlines` covers leases, contracts, insurance, certification
  and compliance but has no auction branch (`observe.ts:1267-1404`); there is no
  `landAuctionAlerts` helper in `allAlerts`. `get_land_auctions` reports raw
  `opensDay`/`closesDay` with no `daysUntilClose`
  (`src/farmbench/tools/registry/land-auctions.ts:81-145`), and the only deadline
  notice is the late Night-close `LAND_AUCTION_CLOSED`. An expansion agent must
  poll the catalog and compute urgency itself.
- **NAV breakdown cannot be fully reconciled (Medium, LE-06).** `computeDetailedNav`
  defines `coopEquity` and `termLoanDebt` (`src/farmbench/engine/scoring.ts:26-39,131-151`),
  but `getNavBreakdown.components` includes neither line
  (`src/farmbench/tools/registry/observability.ts:789-803`). Term-loan debt is
  folded into `debt` (`scoring.ts:136`), so for a pure land borrower the debt is
  visible; `coopEquity` is not. Leased land contributes 0 land NAV and future rent
  is not a NAV liability (`scoring.ts:482-507`), flattering a leasing-heavy plan.
- **Acquisitions are silent (Medium).** `buildObservation` has no land/lease
  acquisition alert, and `buy_land`/auction wins emit no `LAND_ACQUIRED` /
  `LEASE_ACQUIRED` notice; new acres appear only as a silent change to `fields`.
- **`noop_loop` hides the score (Low).** `farmbench run --seed 1` reports steps,
  hash and NAV only; the full scorecard is scripted-driver-only
  (`src/farmbench/cli/commands/run.ts:188-227`).

## Exact fixes

1. **LE-01:** add a state-derived default mode to both tools in
   `src/farmbench/tools/registry/finance.ts:846-953`: source receivables/inventory
   from `computeNav(state)`, `debtCents`/`termLoans` from `state.finance`, `day`
   from `state.clock.day`, `filedDocuments` from
   `lenderFiledDocuments(state.programsState.applications)`, and breaches from a
   real `openCovenantBreaches` seam; keep the current argument path as explicit
   `assumptions`. Verify: taking on a term loan changes both tools with no args.
2. **LE-07:** thread the catalog into `observationWithSessionContext`, add a
   `landAuctionAlerts` helper with `daysUntilOpen`/`daysUntilClose`, and emit one
   `Observation.deadline` per open auction. Add `daysUntilClose` to
   `get_land_auctions` payloads. Verify: a lot closing in 3 days appears as a
   deadline with its id.
3. **LE-06:** add `coopEquity` (and an explicit `termLoanDebt` line) to
   `getNavBreakdown.components` at `observability.ts:789`; add a separate
   `leasedLandUseValue` line and `leaseRentObligationsCents(state)` to
   `outstandingObligationsCents`. Verify `assertNavBreakdownReconciles` passes
   with a visible debt line.
4. Add `LAND_ACQUIRED`/`LEASE_ACQUIRED` notices in `buy_land` and both auction-win
   paths, and a matching observation alert.
