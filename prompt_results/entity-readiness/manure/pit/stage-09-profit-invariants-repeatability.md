# Stage 9 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for `pit` through facility cost, hauling, compliance fees and fines against nutrients returned to fields; reason about a second season; report technical support and economics separately.

## Audit scenario (source-derived, not executed)

| Field | Value |
|---|---|
| Seed | `pit-audit-2026` (declared; no runtime probe) |
| Ruleset | `standard` |
| Opening | 100-head swine herd (housing cap 100) with no pre-existing `manureStorage` seam |
| Horizon | 365 days, yearIndex 0 |

## Source-derived arithmetic (illustrative)

1. **Generation:** 100 swine × 1.5 kg/head/day = 150 kg/day → **54,750 kg/year** (`dailyManureKg`; actual herd accrual uses the same catalog 1.5 rate).
2. **MMP trigger is capacity-based:** `manureStorageAnimalUnits` = capacityKg / 25. A **12,501 kg** pit is >500 AU and triggers MMP; a 12,500 kg pit is exactly 500 AU and is not required (`mmpApplicable` uses `>`).
3. **Pit cost:** `capacityKg × 1.2¢`. A 13,000 kg pit costs **15,600¢**; a 54,750 kg-ish annual-output pit (say 60,000 kg) costs **72,000¢**.
4. **MMP cost:**
   - 13,000 kg = 520 AU: initial filing **25,000¢**, no construction permit, annual fee quote `round(520 × 15) = 7,800¢` (not due in year 0).
   - 60,000 kg = 2,400 AU: initial filing **25,000¢** + construction permit **25,000¢** = 50,000¢; annual fee quote `min(50,000, 2,400 × 15 = 36,000) = 36,000¢` (year 1).
5. **Haul / sale:** `MANURE_KG_PER_LOAD = 22,680 kg`; freight = `distanceKm × loads × 185¢`. At 20 km, selling 54,750 kg in 3 loads costs 11,100¢ freight and, at the catalog `manure` price of **2¢/kg**, earns 109,500¢ — **net 98,400¢**. Selling in four 13,000 kg hauls costs 14,800¢ freight and earns 104,000¢ — **net 89,200¢** (4 hauls ≤ 24/yr cap).
6. **Nutrient value instead of sale:** 54,750 kg swine liquid = 14.46 thousand gal → 723 lb total N, 687 lb first-year N, and at 40% surface-broadcast volatilization 412 lb applied N (5.1 lb P₂O₅/ac, 4.3 lb K₂O/ac on 100 acres). If not sold, the pit is a pure cost; nutrient value is small per acre.
7. **Year-1 margin (illustrative, sale of all manure):** 89,200–98,400¢ haul margin − 15,600¢ pit registration − 25,000¢ initial MMP filing = **+48,600 to +57,800¢** (before year-2 annual fee and other farm costs). If the agent stores a full year in a 60,000 kg pit and does not sell, the same year is **−122,000¢** including the construction-permit fee.
8. **Year-2/maintenance:** facility condition decays 0.5%/month (`structuresWearNight`) → 94% at year end; NAV basis = registration cost × 0.94. Year-2 annual MMP fee for 520 AU is 7,800¢; a late filing past 30 days posts 10% (780¢) capped at 45,000¢. (Not reachable inside year 0 — PIT-02.)

> These figures are source-derived arithmetic, not a fixed-seed simulation result. They depend on the `manure` catalog price (2¢/kg), freight distance, herd head, and whether the agent sells or spreads. Do not treat the positive margin as proof of entity profitability.

## Invariants (source-verified)

- `assertManureStorageState`: unique facility ids, ≤12 facilities, ≤12 windrows, per-year haul cap, windrow `finished + lost == feedstock` (±1), `levelKg ≤ capacityKg`, condition 0–100, overflow marks name live facilities.
- `assertManureManagementPlanState`: clock stamps, fee paid only with a filing, retention year, filing ordering.
- `assertStateInvariants` run by `runTick`; ledger balances; soil nutrient bounds.
- `postLedgerEntry` is the only cash writer for registration/haul/cure/compost/filing/overflow penalties; `sell_bulk_lot` settles a `saleSettled` lot at zero to prevent double credit.

## Repeatability

- **Pit persists across year boundary:** facilities, level, condition, `lastHerdKg`, `overflowMarks`, and `massLedger` are persisted in `extendedSystems` and do not reset at day 365.
- **Haul cap resets per year:** `haulsForYear` filters by `yearIndex`; the invariant checks per-year counts and accepts history from prior years.
- **Second season MMP:** `mmpCadenceWindow` produces due years from `filedAt.yearIndex + 1`; in year 1 the annual update becomes due and `sweepMmpDeadlines` can post the late penalty. Repetition is structurally supported but **not runtime-probed**.
- **Windrow IDs:** sequence uses the cumulative `massLedger.windrowFeedKg` and active suffix, so ids are not reused after application.
- **Risk:** no runtime seed was run; a replay could expose an invariant or balance issue not visible statically. Nothing in the source suggests a harness crash.

## Technical support vs economics

- **Technical support:** registration, fill, overflow, haul/export, cure, land return, setback/winter gates, MMP filing, alerts and NAV wiring all exist in source; the three material technical gaps are PIT-01 (unfiled initial MMP unpenalised), PIT-02 (annual fee unavailable in a 365-day run) and PIT-04 (no spread work order/spreader gate).
- **Economics:** positive only when manure is sold at the catalog price or nutrient value is consciously counted; the MMP threshold is triggered by pit **capacity**, so a large pit incurs the $250 initial fee plus, at ≥1,000 AU, another $250 construction permit and a year-2 annual fee up to $500. An agent that treats the pit as passive storage pays the fees and faces overflow fines.

## Verdict

**Not runtime-verified; source-partially-functional.** The invariant and repeatability design is sound in source; economic viability is conditional and not established by one scenario.
