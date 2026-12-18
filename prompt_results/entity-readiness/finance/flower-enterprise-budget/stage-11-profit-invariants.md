# Stage 11 — Profit, invariants and repeatability

**Stage verdict:** Not functional as a year-scoped, full-cost flower profit loop. A deterministic season path exists (cut labour, graded sales, cooler nights, ledger, NAV and invariants all survive ticks), but the budget is not year-scoped (FBE-02), re-expenses capital (FBE-03), omits required cost lines (FBE-04), corrupts partially sold lot value (FBE-07), and the demand cap is bypassable (FBE-01). Economic viability is **not verifiable** without an authorized fixed-seed run.

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon; second season for year-boundary reconciliation. No fixed-seed dispatcher probe was run; runtime **not re-probed**.

## End-to-end trace (source-derived intended path)

1. Four graded cuts of `cut_flowers` and three of `sunflower_flowers`: `flower-contract.ts#flowerHarvestReady`, `crop-completion.ts` (whole-field) and `crop-zone-commit.ts` (zoned) mint one `-cutN` lot per cut with flower grade and integer bunch quantity; `flowerCutting.cutsThisYear` is the persisted counter.
2. Seed/plug and fertility: planting/nutrient ledger paths post cash, but **no flower budget line** (FBE-04).
3. Cutter hire + per-cut labour: `postFlowerCutLabour` books hours/pay; owner fallback posts cash labour; leased cutter hire not in budget (FBE-04).
4. Cooler nights, grading/packing/cull: `postFlowerCoolerOperatingCost` nightly; `processValueAddedBatch` packaging; `disposeFlowerLot` paid cull; build capital re-expensed (FBE-03).
5. Demand-capped sales: `settleFloristDemand` (one outlet, FBE-01; schema gap FBE-05) plus direct channels (uncapped) post `cash`/`crop_sales` once.
6. Receivables/cash and NAV: `postLedgerEntry` single posting; `computeNav`/`scoreFarmRun` reconcile; stale cull value inflates inventory (FBE-07), cooler basis double in `structures` (FBE-10).
7. Year boundary: `flowerDemandRolloverSnapshot` and invariant checks keep settlement keys/counter seams stable; **budget postings are not year-filtered** (FBE-02), so year 2 inherits year 1.
8. Invariants: `runTick` → `assertSummaryInvariants` always, `assertStateInvariants` on validate cadence → `assertExtendedSubSeams` validates `flowerDemand`/`flowerCutLabour`.
9. Observation: `flowerEnterpriseObservation` reaches `buildObservation` (activity-gated), so the agent sees a margin each tick.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Deterministic cut lifecycle and counters | `flower-contract.ts#flowerHarvestReady/#createFlowerCuttingState`, `crop-completion.ts` | source-verified |
| Single posting + ledger reconciliation | `ledger.ts#postLedgerEntry`, `scoreFarmRun` | source-verified |
| Invariants survive tick/year boundary | `tick.ts#runTick:109-118`, `invariants.ts#assertStateInvariants`, `invariants-extra.ts:3215-3275` | source-verified |
| Rollover snapshot pins demand keys/cull | `flower-enterprise.ts#flowerDemandRolloverSnapshot` | source-verified |
| Year-1 postings leak into year-2 margin | `salePostings`/`cullLossPostings`/`labourLedgerPostings`/`coolerCostCents` | source-verified (FBE-02) |
| Capital build re-expensed each year | `coolerPostings`/`coolerCostCents` | source-verified (FBE-03) |
| Full cost stack incomplete | `FlowerCostProvenance.line`/`costStack` | source-verified (FBE-04) |
| Second season inherits stale lot value | `settleFloristDemand:583-613` | source-verified (FBE-07) |
| Profitability from catalog bunch/ac gross | `economics.ts#grossRevenueCentsPerAcre` (advisory only) | source-verified — not proof of realised margin |

## Technical support vs economic viability

- **Technical support:** Partially functional — the cut→sale→ledger→NAV→observation chain executes on paper, but year scoping, full-cost completeness, single-outlet demand and stale-value defects prevent a clean, repeatable, auditable annual flower margin.
- **Economic viability:** Not verifiable. The catalog bunch-per-acre gross (`7,800,000 c/ac` cut flowers, `4,860,000 c/ac` ornamental sunflowers) is a provisional `estimate`/`low` indicator, not realised margin; no authorized fixed-seed 365-day run was performed, and one seed would not establish enterprise profitability regardless.

**Gates:** Exposed ⚠ (FBE-05) · Reachable ✓ · Executed ✓ · Effective ✗ for full-cost year margin (FBE-02/03/04) · Observable ✓ · Settled ⚠ (FBE-02/07) · Repeatable ✗ for a clean second-season margin.
