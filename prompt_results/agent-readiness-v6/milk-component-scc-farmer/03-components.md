# 03 — Components

## Scope

Trace fat/protein derivation, the Class III base, component premiums/penalties and
grade thresholds into lot value and cash.

## Stage verdict

**Fully functional (source-verified).** Fat/protein derive from persisted stage of
lactation, SCC and mastitis; the calibrated Class III adjustment multiplies the
catalog milk price once at settlement; grade labels are persisted on the lot at
collection and cannot be upgraded by a caller. The main caveat is that the
component band is unreachable above ~400k SCC through `collect` (MC-05, owned by
the SCC stage).

## Evidence matrix

| Gate | Public surface | Registration → availability | Handler / engine | Persisted state | Evidence |
|---|---|---|---|---|---|
| Exposed | `manage_livestock action=collect product=milk` (default `lb`) | `collectLivestock` | calls `deriveMilkComponents`, `milkComponentPricing` | `milkFatPct`, `milkProteinPct`, `netPriceMultiplier`, `grade` on the lot | source-verified |
| Exposed | `sell_product product=milk` | `marketsToolEntries` (`markets.ts`), order 52, phase `M/A/E`; `LIVESTOCK_ONLY_TOOLS` gated by `hasDomain(livestock)` | `sellLivestockProduct` (`registry-livestock-sales.ts`) → `milkSettlementValueCents` | cash / inventory book value | source-verified |
| Effective | derivation | `deriveMilkComponents` (`dairy-operations.ts`) | `fatPct = clamp(3.2 + stage*0.8 - mastitis*0.15 - sccDrag, 2.5, 5.5)`, `proteinPct = clamp(2.9 + stage*0.25 - mastitis*0.08 - sccDrag/2, 2.4, 4.2)`; `stage = clamp((daysInMilk-30)/210)` | written to `herd.milkFatPct`/`milkProteinPct` each tick | source-verified |
| Effective | Class III base | `MILK_CLASS_III_BASE_CENTS_PER_CWT` = midpoint(`1750`,`1950`) = `1850`; catalog `milk` `base_price = 19 c/lb` (Class III midpoint) | `milkSettlementMultiplier` | — | source-verified |
| Effective | component premium/penalty | `proteinPriceAdjustmentCentsPerCwt` (base 3.1%, 210c/lb), `butterfatPriceAdjustmentCentsPerCwt` (base 3.8%, 245c/lb) | `componentMultiplier = clamp(1 + adj/1850, 0.7, 1.25)` | `lot.netPriceMultiplier` | source-verified |
| Effective | grade thresholds | `milkGrade` (`dairy-operations.ts`) | `premium` when `netMultiplier >= 0.95`, no reasons (fat>=3.5, protein>=3.0, SCC<=200); `standard` >=0.8; else `utility` | `lot.grade` | source-verified |
| Effective | lot value → cash | `milkCollectValueCents` books the lot at catalog value (ledger-neutral); `milkSettlementValueCents` applies the frozen multiplier at sale | `livestockSaleBookValueEntries` posts proceeds/book value/margin | `finance.cashCents`, `inventory` | source-verified |

## Trace detail

- **Derivation:** `deriveMilkComponents({daysInMilk, scc, mastitisCases})` is pure
  and shared by `advanceHerdForTick`, `collectLivestock` and the file's readouts.
  The collection path re-derives using the live `herd.scc` (plus a `+120` penalty
  when the parlor calibration is overdue) minus/plus incident write-down.
- **Class III pricing:** `milkSettlementMultiplier` sums the fat and protein
  adjustments (integer cents per cwt), divides by the Class III midpoint (`1850`),
  clamps to `[0.7, 1.25]`, multiplies by the SCC discount factor and clamps the net
  to `0.0–1.25` (rejected gives `0`). `milkComponentPricing` then applies the
  worker skill factor (`0.5–1.25`) and returns `netMultiplier`.
- **Lot freezing (no caller relabel):** `collectLivestock` persists
  `milkFatPct`, `milkProteinPct`, `scc`, `grade` and `netPriceMultiplier` on the
  lot. `sellLivestockProduct` aggregates them with
  `settledMilkPricingFromLots` → `aggregateMilkLotQuality` (quantity-weighted
  components, worst SCC) and `blendMilkSettlementMultiplier` (quantity-weighted
  multiplier for the units actually sold). Caller `milkFatPct`, `milkProteinPct`,
  `scc`, `grade`, `netPriceMultiplier` are ignored and echoed in
  `ignoredCallerArgs`.
- **Ceiling:** `milkNetMultiplierApplied = min(lot multiplier, milkPayableCeiling(outlet))`
  with `1.25` for `processor` and `1.0` for alternate outlets.
- **Cash:** the catalog base (`19 c/lb`) × quantity ×
  `settlementStageMultiplier` (certification + welfare; cereal-like for milk) is
  multiplied by `milkNetMultiplierApplied` via `milkSettlementValueCents`; the
  resulting `revenueCents` is booked through `livestockSaleBookValueEntries`
  (proceeds debit / inventory credit / margin to `livestock_sales`).
- **Worked arithmetic (source-derived, not runtime):** for a mid-lactation cow
  (fat 3.60%, protein 3.05%, SCC 250k) the adjustment is ≈ −59.5 c/cwt →
  component ≈ 0.968, SCC discount 1.0 → 19 c/lb × 0.968 ≈ 18.4 c/lb. For a
  premium profile (fat 4.0%, protein 3.3%, SCC 80k) the adjustment is ≈ +91 c/cwt
  and the SCC premium +40 c/cwt → ≈ 1.072 → ≈ 20.4 c/lb. A high-SCC lot at 450k
  would price at ≈ 0.91 (−75 c/cwt SCC penalty plus SCC drag on the components),
  but see MC-05: `collect` dumps at >400k before that price is ever realised.

## Gaps

- The 400–750k SCC penalized band is reachable only through hand-built state, not
  through `collect` (MC-05, SCC stage).
- `dumpedMilkLossCents` values a Night dump at the Class III band **minimum**
  (`1750 c/cwt` → ~17.5 c/lb) rather than the catalog `19 c/lb` the lot would
  otherwise book (MC-12, Low).
- No fixed-seed 365-day cash result — see [07-profit.md](07-profit.md).

## Post-remediation (2026-12-31)

- **MC-05 — fixed:** collect/sale/`dairyPerCow` share `MILK_SCC_THRESHOLDS.limit`
  (750k), so the 400–750k penalized band is reachable and priced. Stale
  `200k/400k` text in `get_herd_status` was corrected.
- **MC-12 — fixed:** `dumpedMilkLossCents` now values a dump at the catalogue
  `19 c/lb` base (`MILK_CATALOG_BASE_CENTS_PER_LB`), matching collect/sale basis.
