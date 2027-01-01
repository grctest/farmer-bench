# Findings and fixes

Audit of `prompts/sales-prompts/55-biogas-revenue-farmer.md`, fixed seed `1`.
Evidence classes: `source-verified` (file/symbol with live caller) and
`runtime-probed` (public dispatcher; output in
[probes/probe-biogas-revenue.seed1.out](probes/probe-biogas-revenue.seed1.out)).

Severity: **S1** blocks the sales path or a correct agent decision, **S2**
misleads the agent or breaks an advertised mechanic, **S3** polish/accuracy.

---

## F1 (S1) — Build advertises `navDeltaCents: 0` while NAV actually drops 1,000,000c

- **Evidence:** `runtime-probed`. `build_digester` returns
  `navDeltaCents: 0`; `computeNav` before/after the same call is
  `22,158,100 → 21,158,100` (**−1,000,000**).
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents`
  (line 1297) computes
  `DIGESTER_ANNUAL_REVENUE_CENTS + resale − capital − decommission`, adding the
  not-yet-collected 1,000,000c revenue into the build-time NAV delta. Live
  caller chain: `build_digester`
  (`src/farmbench/tools/registry/diversification.ts`, line 361) →
  `buildDigester` (line 1331) → `digesterNavDeltaCents`.
- **Fix:** return
  `Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) − DIGESTER_CAPITAL_CENTS − Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE)`
  (−1,000,000) and publish the future payment separately as
  `annualRevenueCents`; add a unit assertion that the advertised
  `navDeltaCents` equals `computeNav(after) − computeNav(before)`.

## F2 (S1) — No positive return inside a 365-day season

- **Evidence:** `runtime-probed`. Build −2,000,000c; one flat payment
  +996,700c cash; exit +1,000,000c cash → NAV net −1,100c over the season.
  Revenue is flat (1,000,000c at 110 and 150 head).
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#DIGESTER_CAPITAL_CENTS`
  (2,000,000), `#DIGESTER_ANNUAL_REVENUE_CENTS` (1,000,000),
  `#DIVERSIFIED_RESALE_SHARE` (0.6), `#DIVERSIFIED_DECOMMISSION_SHARE` (0.1);
  settlement is once per `clock.yearIndex` via
  `biogasSettlementOnceKey` (called from `#settleBiogasRevenue`), so the season
  can produce at most one payment.
- **Fix:** recalibrate the constants so one season clears its capital cost
  (e.g. annual revenue ≥ 1.4M, or make settlement per phase/quarter with a
  proportional cap), or price the digester structure at its capital basis for
  resale; add a calibration test that build + one season + exit is ≥ 0.

## F3 (S2) — `buildObservation` never shows the installed digester's status or revenue terms

- **Evidence:** `runtime-probed`. After `build_digester` succeeds,
  `get_observation` returns `sales.energyExport: null` and
  `sales` keys `[saleableLots, gradeDiscountLadder, assetSales, elevator]`;
  only `sales.assetSales.structures` shows `DIGESTER-0-1` (resale only). The
  factory-built `energyExport` block carries `digesterAnnualRevenueCents`,
  `digesters[].settledThisYear` and `enablingTool: settle_biogas_revenue`.
- **Source:** `src/farmbench/engine/observe-views.ts` builds `slices.energyExport`
  at ~line 2630; `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`
  (line 164) prunes it because `'energyExport'` sits at index 13 of
  `SALES_SLICE_PRUNE_ORDER` (line 132) while `SALES_SLICE_CHAR_BUDGET` is 900
  (line 116). Live caller chain: `buildObservation` → sales projection →
  `boundSalesSlices`.
- **Fix:** put the digester summary outside the budgeted `sales` slices (a
  dedicated `observation.diversified` block) or add `'energyExport'` to
  `SALES_SLICE_FLOOR`; keep the block small (`annualRevenueCents`,
  `settledThisYear`, `enablingTool`).

## F4 (S2) — Power state is not published in observation until an outage exists

- **Evidence:** `runtime-probed`. At seed 1 day 1,
  `get_observation.infrastructure.power` is `null`, while
  `powerAvailable(state)` is true and `build_digester` would pass; only
  `get_power_status` shows `available`. During `report_grid_outage` the block
  appears and the build fails with `power_unavailable`.
- **Source:** `src/farmbench/engine/observe-views.ts` (~line 4158) projects
  `power` only when `state.extendedSystems?.power` exists;
  `src/farmbench/engine/power-system.ts#powerAvailable` (line 268) returns true
  when the seam is absent. Live caller chain: `buildObservation` →
  `infrastructure` view; `buildDigester` → `powerAvailable`.
- **Fix:** in the observation projection, use
  `powerLoadSheddingPolicy(state)` / `powerAvailable(state)` so the block always
  reports `{available, gridUp, outageDaysRemaining: 0, generatorFuelL}`
  regardless of whether an outage wave has been created yet.

## F5 (S2) — `get_profit_levers` says the digester is available below the herd gate

- **Evidence:** `runtime-probed` at 60 head: `opportunityReport` entry
  `{id:'digester', tool:'build_digester', available: true}`; the real
  `build_digester` call returns `SCALE_NOT_MET` (`requiredHead: 100`).
- **Source:** `src/farmbench/engine/profit-opportunities.ts` lines 586–587 map
  `case 'agritourism': case 'digester': return state.livestock.length > 0 || ...`.
  Live caller: `get_profit_levers` →
  `opportunityAvailabilityReport` (`src/farmbench/engine/profit-opportunities.ts`).
- **Fix:** compute `state.livestock.reduce((t,h)=>t+h.head,0) >= DIGESTER_MIN_HEAD`
  for the `digester` case (import `DIGESTER_MIN_HEAD`) and include
  `headShortfall` in the unavailable reason.

## F6 (S2) — No manure feedstock moves into the digester

- **Evidence:** `source-verified` + `runtime-probed`. The file
  `src/farmbench/engine/diversified-enterprises.ts` contains no reference to
  manure; `settleBiogasRevenue` computes digestate from total head alone
  (`head * DIGESTATE_KG_PER_HEAD_PER_SEASON`), and `herdManureKg` was unchanged
  before/after settlement. `lat.md/environmental-systems.md#Manure storage and valorization`
  documents a manure pool that the digester never debits.
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`
  (line 1467), `#buildDigester` (line 1331);
  `src/farmbench/engine/manure-storage.ts#herdManureKg` (line 392) has no
  digester caller.
- **Fix:** in `settleBiogasRevenue` (or a `feedDigester` action), debit
  `feedstockKg` from the herd pool through
  `src/farmbench/engine/manure-storage.ts#removeManureFromPool`, return a
  registered `INSUFFICIENT_FEEDSTOCK` code when short (add it to
  `src/farmbench/tools/tool-codes.ts`), and publish the feedstock number in
  `get_enterprise_status` and the settlement `data`.

## F7 (S2) — Digestate soil effect is real but negligible

- **Evidence:** `runtime-probed`. Applying 40 kg to a 40-acre field moves
  `nitrogenKgHa` 95 → 98 (+3 kg/ha) and adds 10 kg/ha residue; with
  `DIGESTATE_KG_PER_HEAD_PER_SEASON = 10`, a 110-head digester's whole 1,100 kg
  lot needs 28 field-days (one 40 kg application per day).
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`
  (line 1822; `appliedKg = min(lot.quantity, max(1, round(field.acres)))`,
  `nitrogenKgHa = round(appliedKg * 0.075)`) and the constants at lines 319–322.
- **Fix:** raise the digestate mass constant to a physical scale and let
  `applyDigestate` take an engine-bounded `rateKgPerAcre` (or apply the whole
  lot), so a single field application is agronomically meaningful; publish the
  rate in `lat.md/enterprise-economics.md`.

## F8 (S3) — Settlement cash delta is 996,700 not 1,000,000, and two `revenueCents` disagree

- **Evidence:** `runtime-probed`. `cashDelta = 996,700`
  (`otherIncomeDelta = 1,002,200`) because the engine credits `cash` 2,200 for
  the digestate's own value and 1,100 handling; `settleBiogasRevenue` returns
  `revenueCents = 998,900` internally while the tool overrides it to 1,000,000.
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`
  lines ~1535–1570 (`Digestate production cost basis`, `Digestate handling
  cost`) and `src/farmbench/tools/registry/diversification.ts` lines ~405–415.
- **Fix:** book the inventory against a cost-of-production account instead of
  `cash`, or document the internal transfer; report
  `grossRevenueCents`, `digestateCostCents` and `netCashCents` in one
  consistent set instead of overwriting `revenueCents`.

## F9 (S3) — `settlementDueDay: 365` is published but not enforced

- **Evidence:** `runtime-probed`. `settle_biogas_revenue` succeeds on day 1 of
  the season and day 365 identically; `get_enterprise_status` advertises
  `settlementDueDay: 365`.
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`
  has no day check; the due day is hardcoded in the status block in
  `src/farmbench/tools/registry/diversification.ts` (~line 596).
- **Fix:** gate settlement on `clock.day >= settlementDueDay` (returning an
  `enable_tool`/`TOO_EARLY`-style code) or rename the field to
  `settlementAvailableFromDay` so the status does not promise a deadline.

## F10 (S3) — No automatic year-end settlement and no deadline notice

- **Evidence:** `source-verified` + `runtime-probed`. The only caller of
  `settleBiogasRevenue` is the dispatcher tool; 8 ticks (`runTick`) settled
  nothing and `lastSettledYearIndex` stayed 0. No alert in
  `src/farmbench/engine/observe-alerts.ts` mentions a digester.
- **Source:** grep for `settleBiogasRevenue` finds only
  `src/farmbench/tools/registry/diversification.ts`; Night systems never call
  it.
- **Fix:** add a Night settlement sweep (or an alert at `settlementDueDay`
  naming `settle_biogas_revenue`), so an agent that does not remember the tool
  still sees the unclaimed revenue.

---

## Working controls (not findings)

- Herd gate: `build_digester` at 60 head → `SCALE_NOT_MET` with
  `enablingTool: buy_livestock`.
- Power gate: outage with no generator → `PRECONDITION_FAILED power_unavailable`
  with `buy_automation`/`refuel_generator`.
- Flat revenue: 1,000,000c at 110 and 150 head, `flatRevenue: true`.
- Idempotence: `ALREADY_BUILT`, `ALREADY_SETTLED`, `ALREADY_APPLIED`.
- Resale share: structure 1,200,000c; `sell_structure` refused with
  `enablingTool: retire_enterprise`; `retire_enterprise` pays exactly 1,200,000c
  and discharges the 200,000c decommission once.
- Caller price: `settle_biogas_revenue` rejects a `priceCents` key
  (`VALIDATION_ERROR`, `ignoredArgs`); engine quote is always used.
- Digestate sale block: `byproductSaleGate` refuses digestate at owned sale
  paths (`settlement-guard.ts`, `market-channels.ts`, `markets-specialty.ts`,
  `market-system.ts`).

---

## Implementation status

Implemented on 2026-12-31 against the current tree. Every finding is either
implemented and verified by a test/probe, or noted as already fixed in the tree
and re-verified. Original audit evidence above is unchanged.

| Finding | Severity | Status | Files / symbols changed | Verification evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F1 | S1 | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents`, `#buildDigester` | `tests/unit/biogas-sales-readiness.test.ts` (F1), `tests/unit/engine/enh-energy-lifecycle.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`; `probes/probe-biogas-revenue.seed1.fixed.out` (`navDeltaMatchesAdvertised: true`) | Advertised `navDeltaCents` now equals the real build NAV move (−1,000,000); the future payment is published separately as `annualRevenueCents` (1,500,000). `SCALE_NOT_MET` also publishes `annualRevenueCents`. |
| F2 | S1 | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#DIGESTER_ANNUAL_REVENUE_CENTS` (1,000,000 → 1,500,000) | `tests/unit/biogas-sales-readiness.test.ts` (F2: build + one season + exit leaves NAV > opening) | Flat annual biogas contract raised to 1,500,000c so one 365-day season clears capital, resale haircut and decommission. |
| F3 | S2 | Implemented and verified | `src/farmbench/engine/observe.ts` (`Observation.diversified.digesterStatus`, type + projection) | `tests/unit/biogas-sales-readiness.test.ts` (F3); `probes/probe-biogas-revenue.seed1.fixed.out` (`orientationAfterBuild.digesterStatus`, `salesEnergyExport: null`) | Digester status now rides the unbudgeted `observation.diversified` block (installed, annualRevenueCents, settledThisYear, enablingTool, herd/feedstock gate) so sales-budget pruning cannot hide it. |
| F4 | S2 | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`infrastructure.power.available`), `src/farmbench/engine/observe.ts` type | `tests/unit/biogas-sales-readiness.test.ts` (F4); probe `orientation.obsPower.available: true` | Observation always publishes power availability, even before a power seam exists. |
| F5 | S2 | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts` (`opportunityAvailable` digester case, `totalHerdHead`, `OpportunityAvailabilityRow`), `src/farmbench/engine/observe.ts` (`FullOpportunityRow`) | `tests/unit/biogas-sales-readiness.test.ts` (F5); probe `profitLeversAt60Head` `{available:false, headShortfall:40, requiredHead:100, enablingTool:'buy_livestock'}` | `get_profit_levers` now uses the 100-head gate and publishes the head shortfall. |
| F6 | S2 | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`, `DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON`; `src/farmbench/tools/tool-codes.ts` (`INSUFFICIENT_FEEDSTOCK`); `src/farmbench/tools/registry/diversification.ts` (`get_enterprise_status`); `src/farmbench/engine/observe.ts` | `tests/unit/biogas-sales-readiness.test.ts` (F6/F8, F6 refusal); probe `settle.feedstockKg: 5500`, `herdManureKgAfter: 5500` | Settlement debits `head × 50 kg` from the herd manure pool via `removeManureFromPool`; short pools fail with `INSUFFICIENT_FEEDSTOCK`; the settlement tool and enterprise status publish feedstock numbers. |
| F7 | S2 | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`, `DIGESTATE_RATE_KG_PER_ACRE`, `DIGESTATE_KG_PER_HEAD_PER_SEASON` (10 → 25), `DIGESTATE_NITROGEN_KG_PER_KG`, `DIGESTATE_RESIDUE_KG_PER_KG`; `lat.md/enterprise-economics.md` | `tests/unit/biogas-sales-readiness.test.ts` (F7); probe `digestate` (`nitrogenKgHaDelta: 13`, residue 42) | Application is bounded by `500 kg/acre`, applies the available lot in one call, and converts mass per hectare. The old 40 kg / +3 kg N/ha dose is gone. |
| F8 | S3 | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` (`revenueCents` = gross, `grossRevenueCents`, `netCashCents`, `digestateCostCents`), `src/farmbench/tools/registry/diversification.ts`; `lat.md/enterprise-economics.md` | `tests/energy-settlement.test.ts`, `tests/unit/final-finance-energy.test.ts`, `tests/unit/biogas-sales-readiness.test.ts` (F6/F8); probe `settle.netCashCents === cashDelta === 1491750` | The engine no longer reports a netted `revenueCents`; the tool no longer overwrites it. The paid coproduct cost basis is documented and published as `netCashCents`. |
| F9 | S3 | Implemented and verified (already in tree) | `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` (`NOT_DUE` before day 365), `src/farmbench/tools/registry/diversification.ts` (`settlementDueDay` uses `ENERGY_SETTLEMENT_DAYS`) | `tests/unit/biogas-sales-readiness.test.ts` (F9), `tests/unit/output-feeds-enterprise-fixes.test.ts`, `tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` | Settlement is refused before day 365. The original probe's day-1 OK was stale relative to the current tree. |
| F10 | S3 | Implemented and verified (already in tree) | `src/farmbench/engine/systems.ts#settleBiogasAtYearEndNight` (finance Night pass) | `tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` ("the year-end Night pass settles the biogas contract once", `BIOGAS_AUTO_SETTLED`) | A missed manual day-365 settlement is auto-settled by the year-end Night pass with a notice. |

### Additional test updates

- `tests/energy-settlement.test.ts`, `tests/unit/engine/enh-energy-lifecycle.test.ts`,
  `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`,
  `tests/unit/engine/diversified-enterprises.test.ts`,
  `tests/unit/engine/p1-settlement-economy.test.ts`,
  `tests/unit/engine/enh-energy-structure-sale.test.ts`,
  `tests/unit/engine/v6-diversified-ancillary-fixes.test.ts`,
  `tests/unit/output-feeds-enterprise-fixes.test.ts` were updated to seed the
  herd manure pool required by F6, and the stale nav-delta/`revenueCents`
  assertions were aligned with the fixed contract.
- `tests/unit/final-finance-energy.test.ts` was updated to settle on day 365
  (the current `NOT_DUE` gate) and assert `DIGESTER_ANNUAL_REVENUE_CENTS`.
- `tests/unit/biogas-sales-readiness.test.ts` is the new end-to-end regression
  suite covering F1–F9 through the public dispatcher.
- New probe: `probes/probe-biogas-revenue.seed1.fixed.ts` and its captured
  output `probes/probe-biogas-revenue.seed1.fixed.out`; the original probe and
  `.out` remain untouched as historical evidence.

### Unrelated pre-existing failures observed

- `tests/unit/engine/p1-settlement-economy.test.ts` still fails its
  value-added processing test (`finished.valueCents` 129,000 not `< 93,500`) —
  unrelated to the biogas path and not changed here.
- `lat check` reports 283 pre-existing errors (including broken unrelated
  links and missing test @lat sections); none are introduced by the links
  added in this change.
