# Agent readiness review (v2) — the land-and-capital expansion farmer

This is a fresh re-analysis of whether an AI agent can run a profitable 365-day
season through FarmBench's public tool surface using one narrow strategy: a
scale-up farmer whose edge is acquiring and financing land, leases, water and
machinery. It re-derives every v1 finding against the current code and docs;
v1 (`agent-readiness/land-expansion-leasing-farmer/`) is reference only.

## Scope

- **In scope:** the four-phase / 365-day clock; orientation (`get_credit_status`,
  `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`,
  `get_nav_breakdown`, `get_run_config`); capital (credit, collateral, lender
  covenants, operating lines, term loans, emergency micro-credit); land
  acquisition (auctions, `buy_land`/`sell_land`, closing costs, capital gains,
  bought parcel to farmable field); leasing (fixed/flex/crop-share/pasture,
  rent triggers, notice and renewal, `settle_crop_share`, auction settlement);
  water and infrastructure (water rights, wells, irrigation energy and
  feasibility, tile, infrastructure assets, power); machinery (buy/lease/hire/
  automate, capacity, fuel, maintenance); and settlement/profit (rent, term
  loans, tax, fixed-seed NAV/cash/bankruptcy).
- **Out of scope:** livestock/crop production depth, certification, processing,
  apiary (except where they affect land use, water or cash); farmer home life and
  post-death succession.

## Method

1. Read the root `README.md` and every non-test `lat.md/*.md` doc, excluding
   `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**`. Priority:
   `land-water`, `finance`, `finance-night`, `machinery-labor`,
   `enterprise-economics`, `events-markets`, `state-model`, `scoring`,
   `tool-catalog`, plus the cross-cutting `simulation`, `scheduler`, `tools`,
   `tool-domains`, `invariants`, `error-model`, `architecture`,
   `design-decisions`, `season-workflows`, `agent-readiness`.
2. Read `agent-readiness/implementation-status.md` (7 fix passes) and
   `CHANGELOG.md`, then verified each claim against current source rather than
   trusting those documents.
3. Adopted the persona with a fixed seed (`seed: '1'`), no live model provider.
   Probes used `createRun({seed:'1'})` → `createSession` → `invokeTool` plus the
   `farmbench run --driver scripted_farm_year --seed 1` reference driver.
   Probe families: orientation; acquisition and a losing auction bid; leasing
   and notice tools; water-right purchase and next-tick invariant; credit and
   self-attested large loan; infrastructure/power/machinery capacity.
4. Traced each of the seven stages for exposed / reachable / functional
   (real state mutation and settlement) and checked the source files named in
   section 4 of the prompt.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or
`src/<path>#<symbol>`. All line numbers were checked against the current tree.

## Bottom line (fresh)

The capital/land plumbing has improved materially since v1, but the loop is
still **not agent-ready as a coherent, profitable expansion strategy**.

**What now works (verified):**
- Acquired acres add real, state-derived field-work capacity. `capacityResourcesForState`
  (`src/farmbench/engine/scheduler/capacity.ts:49`) derives machine slots from the
  delivered, serviceable fleet; seed-1 `get_action_capacity` reports `machines: 10`
  instead of the old hard-coded 1. (LE-02)
- Machines carry a stable `fullConditionValueCents` basis, so repairs no longer
  mint NAV (`src/farmbench/engine/machinery.ts#fullConditionValueCents`);
  leased machines now persist `leased: true` plus expiry
  (`src/farmbench/tools/registry/machinery.ts:657`).
- Emergency micro-interest is charged once per 10-day period via
  `microInterestChargedThroughDay` (`src/farmbench/engine/finance.ts:266`),
  not every Night. (LE-12)
- Duplicate same-day notices are deduplicated by `uniqueNoticeId`
  (`src/farmbench/core/ids.ts:116`). (LE-18)
- Lease notice/renewal deadlines now appear in `Observation.deadlines`
  (`src/farmbench/engine/observe.ts:1365`), and observation publishes up to four
  labelled profit opportunities with prerequisites (`lat.md/tools#Observations`;
  `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`).
  (LE-07 partial, LE-19)
- Buying/selling land, auction wins, water-right purchase, tile, infrastructure
  register/inspect/repair, power, machine buy/lease/repair/fuel and Night rent,
  lease, tax and interest settlement all mutate state and post real ledger
  entries. Infrastructure, power and capacity probes succeeded.

**What still breaks for an agent:**
- **Water-right purchase crashes the run (newly confirmed, Blocker).**
  `normalizeWater` writes `lastIrrigationYearIndex` without `lastIrrigationDay`
  (`src/farmbench/engine/water-rights.ts:74-80`); the very next `end_phase` throws
  `TypeError: water.lastIrrigation date is invalid`
  (`invariants-sensing-marketing-water.ts:404`). A persona that must buy water
  cannot advance a single day afterward. (LE-13)
- **Losing a land auction is a harness error (Blocker).** A below-reserve bid
  returned `{ok:false, code:'HARNESS_ERROR', message:'...unregistered result code
  BELOW_RESERVE'}` because `OUTBID`/`BELOW_RESERVE` are not registered tool codes
  (`src/farmbench/tools/registry/land-auctions.ts:273`,
  `src/farmbench/tools/tool-codes.ts`). (LE-17)
- **`get_credit_status` / `get_lender_status` remain argument-driven calculators,
  not state reads** (`src/farmbench/tools/registry/finance.ts:846,875`). (LE-01)
- **Underwriting is inert:** a 900,000,000¢ `equipment_term` loan with
  self-attested `rating:'A'` is approved with no cap or calibrated denial screen
  (`finance-credit.ts:114-196`; `lat.md/finance.md#Credit and debt`). (LE-03)
- **Collateral and covenants do not scale/execute:** `pledge_collateral` writes a
  marker string only; `checkLenderCovenants` returns early because no production
  tool writes `lender_doc:` markers, and the default path still sets the invalid
  `'COVENANT'` sentinel (`src/farmbench/engine/lender.ts:581,663`). (LE-04, LE-05)
- **Lease tech tree is largely dead:** flex/crop-share formulas have no callers,
  AUM grazing leases persist zero rent, there is no notice/termination tool,
  flex/crop-share rent can be double-charged, and `create_lease {}` still creates
  a landless rent liability (`src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`,
  `src/farmbench/tools/registry/leases.ts:334-348`). (LE-09, LE-10)
- **Soil class is discarded** on bought/auction-won fields (`createSoil('loam')`),
  capital gains are report-only, and calibrated land pricing has no production
  caller (`src/farmbench/tools/registry/leases.ts:160,241`). (LE-08)
- **Contractors remain notice-only for spray/plant, and future bookings have no
  Night settlement handler** (`src/farmbench/tools/registry/machinery.ts:1041`,
  `src/farmbench/engine/finance/obligations-night.ts:46`). (LE-11)
- **Tile/water-ops helpers remain dead or off-by-one**, and scheduled
  irrigation/fertigation bypass the water-right feasibility gate
  (`src/farmbench/engine/water-operations.ts:198` vs
  `src/farmbench/engine/agronomy.ts:870`,
  `src/farmbench/tools/registry/crop-animal-expansion.ts:249,278`). (LE-14)
- **Profit is still absent:** seed 1 finishes at NAV 21,936,166¢ vs opening
  27,486,000¢ (profit −5,549,834¢), with `cropSaleRevenueCents: 0`,
  `rejectedCropLots: 1`. The current `scripted.ts` still calls `sell_spot`
  without drying or hauling; the grain-sale fix claimed in
  `implementation-status.md` is not present in the current tree. There is no
  expansion driver and no profitability floor. (LE-16)

## Findings at a glance

Status legend: **FIXED** = re-derived and verified fixed in current code;
**still-open** = reproduced against current code; **partial** = one sub-issue
fixed, others remain.

| ID | Severity | Status | Summary |
|---|---|---|---|
| LE-02 | Blocker | FIXED | Machine/crew capacity now derived from state; added kit/additional fleet slots bind real work orders (`capacity.ts:49`). |
| LE-12 | High | FIXED | Emergency micro-interest charged once per 10 days, not nightly (`finance.ts:266`). |
| LE-17 | Blocker | still-open | Losing a land auction returns unregistered `OUTBID`/`BELOW_RESERVE` → `HARNESS_ERROR` (`land-auctions.ts:273`). |
| LE-13 | Blocker | still-open | `buy_water_right` sets `lastIrrigationYearIndex` without `lastIrrigationDay`; next tick throws invariant error (`water-rights.ts:74-80`). |
| LE-16 | Blocker | still-open | No profitable fixed-seed year; crop revenue 0; no expansion driver or profit floor (`scripted.ts:551`). |
| LE-03 | Blocker | still-open | Calibrated underwriting unwired; huge self-attested loan approved (`finance-credit.ts:114`). |
| LE-04 | Blocker | still-open | Collateral pledges do not raise borrowing base or operating line (`finance-credit.ts:315`). |
| LE-05 | Blocker | still-open | Covenants inert (no `lender_doc` writer); `'COVENANT'` sentinel violates invariant if reached (`lender.ts:581,663`). |
| LE-01 | High | still-open | `get_credit_status`/`get_lender_status` are argument calculators, not state reads (`finance.ts:846,875`). |
| LE-06 | High | partial | `getNavBreakdown` omits `coopEquity`; lease value/future rent invisible in NAV (`observability.ts:789`). |
| LE-07 | High | partial | Lease notice/renewal deadlines FIXED in observation (`observe.ts:1365`); auction deadlines still absent. |
| LE-08 | High | still-open | New fields lose soil class; capital gains report-only; calibrated land pricing dead (`leases.ts:160,241`). |
| LE-09 | High | still-open | Lease formulas dead; AUM rent zero; no notice/termination; double-charge; landless `create_lease` (`leases.ts:334`). |
| LE-10 | Medium | still-open | No `get_lease_status`; `negotiate_lease` broken duplicate; `leaseRentDueToday` unwired. |
| LE-11 | High | still-open | Contractor spray/plant notice-only; future bookings never settle at Night (`machinery.ts:1041`). |
| LE-14 | High | still-open | Tile drainage helpers dead; water-ops off-by-one/no-op; fertigation bypasses water gate (`water-operations.ts:198`). |
| LE-15 | Medium | partial | Leased-machine lifecycle FIXED; acquisition helpers dead, fuel/shop gaps, leased machines carry 0 value basis (`machinery.ts:630`). |
| LE-18 | Medium | FIXED | Duplicate same-day notice ids deduplicated by `uniqueNoticeId` (`ids.ts:116`). |
| LE-19 | Medium | FIXED | Observation publishes up to four labelled opportunities with prerequisites (`observe.ts:841`). |
| LE-20 | Medium | FIXED | Machinery NAV exploit closed by stable full-condition value basis (`machinery.ts:125`). |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads, NAV/payable wall, tool and deadline visibility, seed-1 baseline. |
| [stage-2-capital.md](stage-2-capital.md) | Credit, collateral, covenants, operating lines, term loans, emergency micro-credit. |
| [stage-3-land-acquisition.md](stage-3-land-acquisition.md) | Auctions, buy/sell land, closing costs, capital gains, field creation, soil. |
| [stage-4-leasing.md](stage-4-leasing.md) | Lease forms, rent formulas, notice/renewal, crop-share and auction settlement. |
| [stage-5-water-and-infrastructure.md](stage-5-water-and-infrastructure.md) | Water rights, wells, irrigation, tile, infrastructure assets, power, frost. |
| [stage-6-machinery.md](stage-6-machinery.md) | Buy/lease machines, contractors, automation, capacity, fuel, maintenance. |
| [stage-7-settlement-and-profit.md](stage-7-settlement-and-profit.md) | Night settlement, tax, NAV, bankruptcy, fixed-seed profitability. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with v1 status, current evidence and exact fixes. |

## Severity legend

- **Blocker** — crashes the harness/run, makes a profitable expansion year
  impossible, or leaves the persona's core advantage unwired.
- **High** — silently misleads the agent, mis-prices capital, or drops a
  settlement/deadline.
- **Medium** — dead/duplicate code, unreachable calibration, stale docs, or a
  survivable but value-destroying path.
- **Low** — cosmetic drift, duplicated constants, terminology mismatches.
