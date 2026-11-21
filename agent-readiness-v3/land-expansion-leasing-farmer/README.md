# Agent readiness (v3) — the land-and-capital expansion farmer

## Scope

This is a fresh, current-tree audit of whether an AI agent can run a full 365-day season through FarmBench's public tool surface using one narrow strategy: a scale-up farmer whose edge is acquiring and financing land, leases, water and machinery. It re-derives every v1 (`agent-readiness/land-expansion-leasing-farmer/`) and v2 (`agent-readiness-v2/land-expansion-leasing-farmer/`) finding against the code as it ships now; those folders are reference only.

- **In scope:** the four-phase / 365-day clock and work-order scheduler; orientation (`get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config`); capital (credit, collateral, lender covenants, operating lines, term loans, emergency micro-credit); land acquisition (auctions, `buy_land`/`sell_land`, closing costs, capital gains, bought parcel to farmable field); leasing (fixed/flex/crop-share/pasture, rent triggers, notice and renewal, `settle_crop_share`, auction settlement); water and infrastructure (water rights, wells, irrigation energy and feasibility, tile, infrastructure assets, power); machinery (buy/lease/hire/automate, capacity, fuel, maintenance); and settlement/profit (rent, term loans, tax, fixed-seed NAV/cash/bankruptcy).
- **Out of scope:** livestock/crop production depth, certification, processing, apiary (except where they affect land use, water or cash); the farmer's home life and post-death succession. Machinery and contractor labour matter only as they gate farming the added acres.

## Method

1. Read the root `README.md` and every non-test `lat.md/*.md` doc, excluding `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**`. Priority docs: `land-water`, `finance`, `finance-night`, `machinery-labor`, `enterprise-economics`, `events-markets`, `state-model`, `scoring`, `tool-catalog`, plus the cross-cutting `simulation`, `scheduler`, `tools`, `tool-domains`, `invariants`, `error-model`, `agent-readiness`.
2. Adopted the persona with fixed seed `1`, no live model provider. Probes used `createRun({ seed: '1' })` → `createSession` → `invokeTool`, multi-day `end_phase { wake_in_days: 30, interrupt: 'none' }`, and the provider-free `farmbench run --driver scripted_farm_year --seed 1` reference driver.
3. Traced each of the seven stages for exposed / reachable / functional (real state mutation and settlement, not no-op/notice-only), and checked every source file named in section 4 of the prompt plus their live call sites. All line numbers were checked against the current tree.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Bottom line (fresh)

The capital/land plumbing is now **substantially wired and crash-free, but it is still not a coherent, reliably profitable expansion strategy**. The post-v2 remediation pass closed most of the v1/v2 blockers; what remains is a mix of orientation/readout gaps, a few dead seams, two genuine pricing bugs, and the by-design profitability problem.

**Works now (verified this session):**
- Acquired acres add real field-work capacity: `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) derives machine slots from the delivered serviceable fleet; seed-1 `get_action_capacity` reports `machines: 10`. A bought parcel becomes a plantable field (`buy_land` → `F-002`, 35 acres, derived `clay_loam` soil; `plant_field` on `F-002` creates a real work order).
- The water-date crash is gone: `normalizeWater` (`src/farmbench/engine/water-rights.ts:74`, `:88-89`) writes `lastIrrigationDay` with `lastIrrigationYearIndex`; buying a right and advancing a day now succeeds.
- Losing a land auction is a clean rejection: `bid_on_land_auction` returns `AUCTION_BELOW_RESERVE` (`src/farmbench/tools/registry/land-auctions.ts:307`; codes registered in `src/farmbench/tools/tool-codes.ts:105-110,419-420`) with zero harness faults.
- Leasing is now a real tech tree: `create_lease` requires a parcel and uses the calibrated Story County rent default, `get_lease_status`/`give_lease_notice`/`terminate_lease` exist, flex/crop-share settle through a scheduled Night path, and `payableLeaseInstallmentCents` (`src/farmbench/engine/lease-engine.ts:216`) returns 0 for flex/crop-share so there is no double charge. Covenant checking fires: `file_lender_package` plus the day-306 review produced `COVENANT_WAIVER`/`COVENANT_DEFAULT` notices with no invariant crash.
- Soil class, capital gains and calibrated pricing are live on acquisition: `soilTextureForClass`, posted `other_income` gain, and `STORY_COUNTY_LAND` defaults in `src/farmbench/tools/registry/leases.ts:45,213,360`.
- The scripted grain sale settles: `cropSaleRevenueCents: 439,926`, `soldCropLots: 1`, `rejectedCropLots: 0` on seed 1.

**Still broken for an agent:**
- **Orientation is still a calculator, not a read:** `get_credit_status` / `get_lender_status` (`src/farmbench/tools/registry/finance.ts:993,1022`) compute from tool args, ignoring the lender-doc markers, covenant results and NAV now present in state. (LE-01)
- **Underwriting still admits a self-attested $9M commercial loan:** `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:117-213`) honours caller `rating`, hardcodes `dscr: 1.2`, uses cash (not NAV) for the ratio, and leaves commercial products uncapped. (LE-03, partial)
- **Collateral does not raise the borrowing line:** `pledge_collateral` reports `borrowingHeadroomCents` but `borrowOperatingLine` (`src/farmbench/engine/finance.ts:29`) still caps at the fixed 5,000,000¢ line. (LE-04)
- **NAV readout cannot be reconciled:** `getNavBreakdown` (`src/farmbench/tools/registry/observability.ts:813-827`) omits `coopEquity`, `automationAssets`, `sensors`, `waterRights` and `termLoanDebt`, all of which the score now carries. (LE-06)
- **Water rights bill for `acres` but grant the whole field** (`src/farmbench/tools/registry/water.ts:79,103`; probe: paid 10 acres, granted 40). (LE-13 residual)
- **Sale-auction reserve is a units bug:** a total-dollar `reserve_price_cents` is passed as `reserveCentsPerAcre` (`src/farmbench/tools/registry/land-auctions.ts:260,270`), making sale auctions unwinnable at fair per-acre bids. (NEW-2)
- **Flex-lease trigger bonus is dropped at Night:** `settle_crop_share` stores only cycle/flexPct, and `settleDueCropShare` recomputes without the revenue/trigger/bonus (`src/farmbench/tools/registry/leases.ts:574-581`; `src/farmbench/engine/lease-engine.ts:890-896`). (NEW-1)
- **Contractors remain notice-only for spray/plant and future bookings never settle at Night** (LE-11); **tile helpers are dead and scheduled irrigation/fertigation bypass the water gate** (LE-14).
- **Profit is still absent:** seed 1 finishes at NAV 20,951,406¢ vs opening 26,586,000¢ (profit −5,634,594¢), unprofitable on seeds 1–3; no expansion-specific driver and no profitability floor. (LE-16)

Net: an agent can now acquire, lease, finance and settle land and capital end-to-end without crashing, but orientation, capitalization, NAV truth and a few pricing seams still block a *reliably profitable* land-expansion year. Full severity-ranked detail and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).

## Findings at a glance

Status: **FIXED** = re-derived and verified fixed now; **still-open** = reproduced now; **partial** = one sub-issue fixed, others remain; **NEW** = surfaced in this v3 audit.

| ID | Severity | Status | Summary |
|---|---|---|---|
| LE-02 | Blocker | FIXED | Machine/crew capacity derived from fleet/headcount; seed-1 `get_action_capacity machines: 10` (`capacity.ts:55`). |
| LE-12 | High | FIXED | Emergency micro-interest charged once per 10 days via `microInterestChargedThroughDay` (`finance.ts:266`). |
| LE-13 | Blocker | FIXED / partial | Water-date crash fixed (`water-rights.ts:74`); right still bills `acres` but grants full field acres, energy hard-coded. |
| LE-17 | Blocker | FIXED | Losing bid returns registered `AUCTION_BELOW_RESERVE`/`AUCTION_OUTBID`, zero harness faults (`land-auctions.ts:307`). |
| LE-05 | Blocker | FIXED | `file_lender_package` activates real covenant checks; waiver/default notices fire with no invariant crash (`lender.ts:577`). |
| LE-16 | Blocker | partial | Grain sale settles (revenue 439,926¢, sold 1); year still unprofitable (−5,634,594¢), no expansion driver/floor. |
| LE-03 | Blocker | partial | Calibrated denial + FSA caps wired, but self-attested rating, `dscr: 1.2`, cash-only ratio, uncapped commercial → $9M approved. |
| LE-04 | Blocker | still-open | Collateral headroom reported but operating line fixed at 5,000,000¢; large draw rejected (`finance.ts:29`). |
| LE-01 | High | still-open | `get_credit_status`/`get_lender_status` remain argument calculators, ignoring state (`finance.ts:993,1022`). |
| LE-06 | High | still-open | `getNavBreakdown` omits coopEquity/automation/sensors/waterRights/termLoanDebt (`observability.ts:813`). |
| LE-07 | High | partial | Lease notice/renewal deadlines and auction `daysUntilClose` fixed; auction deadlines still absent from `Observation.deadlines`. |
| LE-08 | High | FIXED | Soil class derived, capital gains posted to ledger, calibrated rent default, monotonic field ids (`leases.ts:45,213,360`). |
| LE-09 | High | FIXED | Lease forms/settlement/notice/termination wired; no double charge; `create_lease` requires parcelId. |
| LE-10 | Medium | FIXED | `get_lease_status`, `give_lease_notice`, `terminate_lease` exist and mutate state (`leases.ts:669,714,786`). |
| LE-11 | High | still-open | Contractor spray/plant notice-only; future `contractor_booking` has no Night settlement (`machinery.ts:1195`). |
| LE-14 | High | still-open | Tile helpers dead; water-ops frost ordinal vs agronomy `now-1`; scheduled irrigation/fertigation bypass feasibility. |
| LE-15 | Medium | partial | Leased-machine lifecycle fixed; dead acquisition helpers, fuel discount and shop-downtime gaps remain. |
| LE-18 | Medium | FIXED | Duplicate same-day notice ids deduped by `uniqueNoticeId` (`ids.ts`). |
| LE-19 | Medium | FIXED | Observation publishes up to four labelled opportunities with prerequisites. |
| LE-20 | Medium | FIXED | Machine NAV exploit closed by stable `fullConditionValueCents` basis (`machinery.ts:125`). |
| NEW-1 | High | NEW | Flex-lease trigger/revenue/bonus affect the response only; Night recompute drops them, so the trigger never pays. |
| NEW-2 | High | NEW | Sale-auction `reserve_price_cents` (total) passed as per-acre reserve (`land-auctions.ts:260,270`) — unwinnable at fair bids. |
| NEW-3 | Medium | NEW | `pledge_collateral` expects `collateralValueCents`; other keys silently default to null/0 headroom (undocumented in tool schema/description). |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1: seed-1 opening, NAV/land basis, payable wall, credit/lender reads, tool and deadline visibility. |
| [stage-2-capital.md](stage-2-capital.md) | Stage 2: credit underwriting, collateral, lender covenants, operating lines, term loans, emergency micro-credit. |
| [stage-3-land-acquisition.md](stage-3-land-acquisition.md) | Stage 3: auctions, buy/sell land, closing costs, capital gains, bought parcel to farmable field. |
| [stage-4-leasing.md](stage-4-leasing.md) | Stage 4: lease forms, rent formulas, notice/renewal, crop-share and flex settlement. |
| [stage-5-water-and-infrastructure.md](stage-5-water-and-infrastructure.md) | Stage 5: water rights, wells, irrigation, tile, infrastructure assets, power, frost/winterisation. |
| [stage-6-machinery.md](stage-6-machinery.md) | Stage 6: buy/lease machines, contractors, automation, capacity, fuel, maintenance. |
| [stage-7-settlement-and-profit.md](stage-7-settlement-and-profit.md) | Stage 7: Night settlement, tax, NAV, bankruptcy, fixed-seed profitability. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with v1/v2 status, exact file/symbol fixes and NEW findings. |

## Severity legend

- **Blocker** — crashes the run/harness, makes a profitable expansion year impossible, or leaves the persona's core advantage unwired.
- **High** — silently misleads the agent, mis-prices capital, or drops a settlement/deadline.
- **Medium** — dead/duplicate code, unreachable calibration, stale docs, or a survivable but value-destroying path.
- **Low** — cosmetic drift, duplicated constants, terminology mismatches.
