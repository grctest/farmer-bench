# Prompt: The land-and-capital expansion farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a scale-up farmer whose edge is acquiring and financing land, leases, water, and machinery**. The purpose is to find out whether this narrower capital/land tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Parcels/ownership, Leases, Water rights, Drainage, Irrigation timing/hazards, Farm utilities, Reconsidered land enterprises.
- `lat.md/finance.md` — Credit and debt, Lender covenants/collateral, Obligations/tax/bankruptcy, Night settlement.
- `lat.md/machinery-labor.md` — Machinery wear, Fuel, Acquisition and auctions, Contractor capacity.
- `lat.md/enterprise-economics.md` — Upkeep, insurance, lending; `lat.md/events-markets.md` — market/price pressure.
- `lat.md/state-model.md`, `lat.md/scoring.md` — NAV and terminal outcomes; `lat.md/tool-catalog.md` — land/lease/finance/machinery tool groups.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a land-expansion operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this expanding farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent evaluates credit and collateral, buys land at auction or takes fixed/flex/crop-share leases, acquires water rights, installs tile drainage and infrastructure, buys/leases machinery, farms the added acres, and settles rent, loans, property tax, and notices before deadlines. It does not specialize in livestock depth, processing, or certification except where they affect land use or cash flow.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config`.
2. **Capital** — `request_credit`, `pledge_collateral`, lender covenants/denial triggers, `borrow_operating_line`, `issueTermLoan` paths, interest and emergency micro-credit.
3. **Land acquisition** — land auction tools, `buy_land`, `sell_land`, closing costs, capital gains; does a bought parcel become a farmable field for `plant_field`?
4. **Leasing** — fixed/flex/crop-share/pasture lease tools, `leaseRentDueToday`, `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, notice deadlines, renewal/missed-notice recurrence, `settle_crop_share`, `bid_on_land_auction`.
5. **Water and infrastructure** — `buy_water_right`, `test_well`, irrigation feasibility/energy, `install_tile`, `register_infrastructure_asset`/`inspect`/`repair`, power/generator.
6. **Machinery** — `buy_machine`, `lease_machine`, `hire_contractor`, `buy_automation`, maintenance/parts, fuel deliveries; do extra acres get the capacity they need?
7. **Settlement and profit** — rent/installments, term loans, property tax, MMP/fees if applicable, and a fixed-seed 365-day NAV/cash result; does expansion pay back or trigger bankruptcy?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/parcel-transfers.ts` (`parcelClosingCostsCents`, `parcelCapitalGainCents`, `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `grazingLeaseCents`), `src/farmbench/engine/lease-engine.ts` (`createLeaseAgreement`, `LEASE_TERM_LENGTH_DAYS`, `leaseRentDueToday`, `cropShareSettlement`, `renegotiateLeaseRent`, `settleDueCropShare`), `src/farmbench/engine/leases.ts` (`leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `leaseRenews`), and `src/farmbench/tools/registry/leases.ts`, `registry/land-auctions.ts#landAuctionsToolEntries` for the public `bid_on_land_auction` tool (the internal `settleLeaseAuction` helper is not an agent tool).
- `src/farmbench/engine/water-rights.ts` (`acquireWaterRight`, `checkIrrigationFeasibility`, `irrigationEnergyCostCents`, `frostPlantingGate`, `winterisationStatus`), `src/farmbench/tools/registry/water.ts` (`buy_water_right`, `test_well`), `src/farmbench/engine/tile-drainage.ts`, `infrastructure-assets.ts`, `power-system.ts`, `src/farmbench/tools/registry/infrastructure.ts`.
- `src/farmbench/engine/credit.ts`, `lender.ts` (`LENDER_COVENANTS`, `checkLenderCovenants`, `borrowingBaseCents`, `lienSaleGuard`, `lenderReviewWindowOpen`), `src/farmbench/tools/registry/finance-credit.ts` (`request_credit`, `pledge_collateral`, `release_lien`), `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations`/`project_cash_flow`, `src/farmbench/engine/finance/obligations-night.ts`.
- `src/farmbench/engine/equipment-acquisition.ts` (`buyMachine`, `sellMachine`, `leaseMachineCostCents`), `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`, `hire_contractor`), `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/automation-assets.ts`.
- `src/farmbench/engine/state/land-state.ts`, `src/farmbench/engine/facade.ts#createRun`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/observe.ts#buildObservation` — do acquired acres appear in fields/NAV/alerts, and are auction/lease deadlines visible in time to act?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock/crop production depth, certification, processing, or apiary except where they affect land use, water, or cash. The lens is whether capital and land mechanics are reachable, settle correctly, and can pay back within one season.

## 6. Deliverables

Create a new folder named `agent-readiness/land-expansion-leasing-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
