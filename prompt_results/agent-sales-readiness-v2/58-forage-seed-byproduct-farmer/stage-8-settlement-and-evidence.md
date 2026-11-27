# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed year shows forage/byproduct value landing in cash/receivables/NAV/buyer standing. **Hay cash is measured by a committed scenario, but the lot is fabricated at a flat price with no RFV, and neither a 365-day forage lifecycle nor any seed/byproduct measurement exists.**

## What works

- `docs/reference/scripted-year-baseline.json` includes `mechanicScenarios[forage_byproduct_sale]` with `core: true`, `outcome: completed`, `ledgerBalanced: true`, `targetAccount: cash`, `targetValueFlowCents: 1800` and `sell_forage: OK`, driven by `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts:1207-1227,1230`). [[lat.md/validity-evidence#Validity evidence#Baselines]]
- Source-verified caller chains cover the section-4 symbols that exist: `FORAGE_STORAGE` → spoil/bale (`forage.ts:323,427`); `advanceForageNight` → `labor-system.ts:555`; `sell_forage` → dispatcher; `seedOrderDepositCents` → order payload (`input-market.ts:870`). No dead caller is found among these.
- The `sell_forage` quote is engine-derived and caller-price-free (`markets.ts:490-500`), so the measured cash flow cannot be forged by the driver.

## What is broken or missing for an AI agent

- **F-05 — the artifact fabricates a flat hay lot.** `forage_byproduct_sale.setup` injects `L-P7-HAY` with `productId:'hay', quantity:100, valueCents:10_000` and no `testedRfv` (`scripted.ts:1208-1219`), then calls `sell_forage` with `quantityKg:100` (`:1222-1225`). It therefore measures the flat 18¢/kg catalog price (1,800 cents) and cannot show an RFV premium.
- **F-05 — no 365-day forage driver.** `runScriptedFarmYear` has no forage schedule/test/bale sequence, so there is no season-level proof that mow→rake→bale→test→sell is reachable or profitable; the committed year artifact's `harvestedCropLots` refers to grain, not hay.
- **F-02/F-03 — no seed or byproduct revenue measurement.** No scenario calls a seed or byproduct sale (none exists), and the artifact records no such attempt, so the "no revenue path" finding is source-only.
- **Published prose drift:** `README.md:3` and `[[lat.md/validity-evidence#Validity evidence#Baselines]]` quote seed profits −478,835/+945,707/+1,469,650 while the artifact records −470,673/+883,993/+1,511,275; the checked artifact is authoritative.
- **F-07 — no runtime confirmation.** Four EIO-blocked probe retries mean even the reachability of `sell_forage`/`sell_product` on this mount is source/artifact-verified only.

## How to fix

1. Add a `forage_rfv` lifecycle driver that schedules a cut, bales, runs `manage_forage action=test`, waits for nightly resolution, and sells through `sell_forage`, recording `testedRfv`, `pricePerKg`, `revenueCents` and `bookValueCents`.
2. Add a seeded RFV-vs-flat counterfactual on seed 1 asserting tested revenue exceeds the flat catalog baseline, and extend `mechanicBands` to cover it.
3. If seed/byproduct revenue paths are added (F-02/F-03), extend the artifact with their cash deltas; otherwise record an explicit negative assertion that no sale tool posts cash for those ids.
4. Regenerate baseline prose from the artifact and pin the reproducible absolute-bun probe command in audit tooling.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json` (`mechanicScenarios[forage_byproduct_sale]`, `attempts`, `mechanicBands`); `scripted.ts:1207-1227,1230`; `forage.ts:299,357-388`; `markets.ts:490-522`; `README.md:3`; `[[lat.md/validity-evidence#Validity evidence#Baselines]]`. No fixed-seed probe result is available (F-07).
