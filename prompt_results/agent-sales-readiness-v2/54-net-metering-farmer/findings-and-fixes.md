# Findings and fixes — net-metering farmer (v2)

Original v2 audit of the grid-export value flow. Every section-4 symbol was opened and all callers traced across `src/` and `tests/`; the export-meter/quote/settlement seam, tool registration and schemas, observation/opportunity surfaces, power gating, catalog ordering, irrigation cost posting and night automation were checked. The intended `--seed 1` probe was blocked by EIO, so no probe result is claimed.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | The export meter fills only from energy-contract settlement; no standalone surplus-power or power-sold-vs-used path exists. | 6, 8 |
| F-02 | **High** | Electricity catalog row is buy-only, unorderable (no `utility` supplier) and price-unused at runtime; price is a duplicated literal. | 4, 5 |
| F-03 | Medium-High | `powerAvailable` is true by default and does not gate manual irrigation work orders, so outage state cannot avoid the main power cost. | 2, 3 |
| F-04 | **High** | No power-export driver or baseline fields; no runtime evidence of a power receivable/credit. | 8 |
| F-05 | Medium | Export tariff is a flat 8c/kWh constant unrelated to the 12c/kWh catalog input price or time-of-use. | 4, 6 |
| F-06 | Low | Two duplicate tools (`sell_power_export`, `settle_power_export`) settle the same meter, and the observation export slice is always shown with 0 kWh. | 1, 6 |
| F-07 | Low | Export settlement has no standing/NAV reconciliation in result data. | 6, 8 |
| F-08 | Info (works) | State-metered export settlement, caller price/quantity rejection, outage mutation, nightly fuel debit, automation gating, irrigation cash debit. | 2–7 |
| F-09 | Info (Low) | Energy settlement's weather seed is never bound to the run seed, so the source of metered export kWh is seed-independent. | 6 |
| F-10 | Info (Low) | Probe unreproducible under EIO; no runtime result fabricated. | 8 |

---

## F-01 — Medium-High — export meter is coupled only to energy sites

- **Evidence:** the sole production caller of `creditPowerExportMeter` (`src/farmbench/engine/power-system.ts:302-339`) is `settleEnergyContracts` at `src/farmbench/engine/diversified-enterprises.ts:766-811`, crediting `exportKwh = round(kwhGenerated × ENERGY_GRID_EXPORT_SHARE)` (`:744`). `retire_enterprise target='energy'` removes sites and `field.energyUse` without crediting the meter (`src/farmbench/tools/registry/diversification.ts:427-499`). No other state mutation adds export kWh. [[lat.md/enterprise-economics#Diversified enterprises]]
- **Effect:** a farmer without solar/wind capacity can never accumulate export kWh, so `sell_power_export`/`settle_power_export` always return `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE`. There is no "power sold vs used" meter and no standalone surplus path.
- **Fix:** add a state-owned generation/consumption meter (or wire other generation sources) so export kWh can accrue independently of energy-contract settlement; publish `exportedKwh` vs `consumedKwh` in `get_power_status` and observation.

## F-02 — High — electricity is an unorderable, unread catalog row

- **Evidence:** `src/farmbench/catalog/data/products/utility.json:5-16` sets `supplier_id: null` and `category: utility`. No `supplier_policies` entry in `src/farmbench/catalog/data/products/manifest.json:46+` includes `utility`, and `placeInputOrder` rejects categories a supplier does not offer (`src/farmbench/engine/input-market.ts:507-517`), so `order_input` cannot buy electricity. A `src/` grep finds no reader of the row's `base_price`; `irrigationEnergyCostCents` uses `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`src/farmbench/engine/water-rights.ts:57-58,441`). [[lat.md/catalog-domains#Products, markets, and finance]]
- **Effect:** "buy electricity as an input" is not executable, and the catalog's price/provenance is cosmetic. An agent cannot discover a buyable electricity product through the public surface.
- **Fix:** add a `utility` supplier policy plus a real `order_input`/stock/cash path consumed by irrigation, or document the row as a non-transactable anchor and route `irrigationEnergyCostCents` through the catalog value. Add a catalog test that anchor == settlement price.

## F-03 — Medium-High — power gate is vacuous by default and bypassable

- **Evidence:** `powerAvailable` returns `true` when `state.extendedSystems.power` is absent (`src/farmbench/engine/power-system.ts:95-103`) — the canonical opening has no power seam. Live callers gate automation (`src/farmbench/engine/automation.ts:194,289,332`), cameras/security, herd work and digester build (`src/farmbench/engine/diversified-enterprises.ts:853-863`), but `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:899-1031`) never checks power. The manual `irrigate_field` work order (`src/farmbench/tools/registry/field-work.ts:145`) therefore still pumps and debits cash with the grid down. [[lat.md/land-water#Farm utilities]]
- **Effect:** the persona's main power-consuming action is ungated, so outage state cannot be used to avoid energy cost and the gate is inert in a default run.
- **Fix:** check `powerAvailable(state)` in the irrigation work-order creation/completion path with a domain rejection naming `get_power_status`/`refuel_generator`, and seed/advertise a default power seam preserving hash compatibility.

## F-04 — High — no runtime power-export evidence

- **Evidence:** no driver or scenario calls `sell_power_export`/`settle_power_export`; `SALES_MECHANIC_SCENARIOS` (`src/farmbench/runner/scripted.ts:45-58`) contains no power-export entry, and `docs/reference/scripted-year-baseline.json` records no export meter/credit/receivable fields (top-level seed-1 profit −470,673). [[lat.md/validity-evidence#Baselines]]
- **Effect:** there is no committed artifact proving that a power credit lands in cash, receivables, NAV or standing over a fixed-seed season; the profitable seeds are crop-driven.
- **Fix:** add a `power_export` mechanic scenario that seeds or generates export kWh, calls the export tool, and publishes meter/credit/cash/NAV deltas in the baseline and `scripts/check-reference-year.ts`.

## F-05 — Medium — flat tariff disconnected from the catalog price

- **Evidence:** `POWER_EXPORT_CENTS_PER_KWH = 8` (`src/farmbench/engine/power-system.ts:35`) is the sole export tariff, while the purchased-input anchor is 12c/kWh (`utility.json:10`) — also unused, so neither is catalog-authoritative at runtime. There is no time-of-use or standing adjustment. [[lat.md/events-markets#Markets and prices]]
- **Effect:** the buy/sell spread is an arbitrary constant, so an agent cannot model net-metering economics from catalog data.
- **Fix:** source both buy and export prices from the catalog/calibration registry with a documented spread, and expose them in `get_power_status`.

## F-06 — Low — duplicate tools and always-on export slice

- **Evidence:** `sell_power_export` and `settle_power_export` both call `settlePowerExport(state, state.clock)` with nearly identical ignored-arg handling (`src/farmbench/tools/registry/diversification.ts:168-244`). Observation emits `sales.energyExport` whenever `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0` (`src/farmbench/engine/observe-views.ts:722-730`); since the digester delta is positive by construction, every farm sees an export slice with 0 kWh and `enablingTool: 'settle_power_export'`.
- **Effect:** two tool names for one action confuse tool selection, and a permanently advertised export credit with no meter is misleading.
- **Fix:** keep one canonical export tool (alias the other), and gate the observation slice on a positive meter with a separate cost-only advisory when no export path is active.

## F-07 — Low — no standing or NAV reconciliation on export settlement

- **Evidence:** `settlePowerExport` posts cash/other_income and returns kWh, tariff and credit (`src/farmbench/engine/power-system.ts:390-438`) with no `adjustReputation` call and no NAV delta field.
- **Effect:** export credit cannot move buyer standing and cannot be reconciled to the score from tool output.
- **Fix:** add a settlement ticket with NAV delta and decide whether a utility/counterparty standing should change.

## F-08 — Info (verified working, no fix required)

- `reportGridOutage`/`advancePowerNight` are live, mutating state: bounded outage, generator fuel burn and a priced `utilities`/`cash` ledger entry with recomputed cash (`src/farmbench/engine/power-system.ts:106-134,141-220`); nightly caller `src/farmbench/engine/automation.ts:371`; tools `src/farmbench/tools/registry/operations.ts:704-745`; storm ingress `power-system.ts:223-258`. The v1 "notice-only" suspicion is disproved.
- `powerAvailable` genuinely gates automation, cameras, security, herd work and digester build (`automation.ts:194,289,332`; `diversified-enterprises.ts:853-863`). [[lat.md/land-water#Farm utilities]]
- Irrigation electricity is a real cash debit: `irrigationEnergyCostCents` (`src/farmbench/engine/water-rights.ts:434-450`) is called by `applyIrrigateCompletion` (`:1022-1031`) and posted to utilities/cash with recomputed `finance.cashCents` (`:1050-1065`).
- Export settlement is real and price-authoritative: state-derived quote, balanced cash/other_income posting, meter reset and stamps (`power-system.ts:342-439`); both tools ignore caller `priceCents`/`tariffCentsPerKwh`/`exportKwh` and echo `ignoredArgs` (`diversification.ts:176-208,220-241`).
- Public tool registration intact (`src/farmbench/tools/registry.ts:172`; `diversification.ts:38`); general sale paths also reject caller marks (`src/farmbench/engine/market-sale-paths.ts`).

## F-09 — Info (Low) — export kWh provenance is seed-independent

- **Evidence:** export kWh accrues only from energy settlement, which uses `energyWeatherSeedForState(state)` (`src/farmbench/tools/registry/diversification.ts:126`). That helper prefers `state.runConfig?.weatherSeed` but no `src/` writer sets it, falling back to a climate/field hash (`src/farmbench/engine/diversified-enterprises.ts:117-129`). [[lat.md/simulation#Determinism]]
- **Effect:** metered export quantities (and therefore credits) cannot vary with the run seed until the seed is threaded through.
- **Fix:** publish the run seed on `runConfig.weatherSeed` in `createRun`/drivers (shared with the solar/wind audit) and re-run the export scenario across seeds.

## F-10 — Info (Low) — probe limitation

- **Evidence:** three attempts to run `bun run farmbench run --driver scripted_farm_year --seed 1` failed with `EIO reading .../src/farmbench/cli.ts` and `Input/output error` on the Bun binary. `lat search`/`lat check` were also unreliable on this mount. No result was fabricated.
- **Effect:** findings are source- and artifact-verified; runtime power-export behaviour is unprobed in this run.
- **Fix:** re-run the fixed-seed and a power-export scenario on stable local storage with a pinned Bun path.

## Resolved since v1

- **No grid-export mechanic (v1 F-01):** `PowerState.exportMeterKwh` and friends (`src/farmbench/engine/power-system.ts:13-32`), `powerExportQuoteCents`/`settlePowerExport` (`:342-439`) and two tools (`src/farmbench/tools/registry/diversification.ts:168-244`) now settle a real engine-tariff credit — with the coupling caveat in F-01.
- **Export terms not observable (v1 F-04):** `sales.energyExport` slice (`src/farmbench/engine/observe-views.ts:722-730`) and `sell_power_export` opportunity (`src/farmbench/engine/profit-opportunities.ts:321-325`).
- **Outage handling notice-only (v1 F-06):** disproved — real fuel burn and cash posting (`src/farmbench/engine/power-system.ts:170-220`; `src/farmbench/engine/automation.ts:371`).

## Recommended fix order

1. **F-04, F-01** — add a power-export driver and decouple the export meter from energy-site settlement so there is something to settle and runtime evidence that it pays.
2. **F-02** — make the electricity row purchasable and catalog-authoritative (or explicitly a non-transactable anchor with a real price reader).
3. **F-03** — apply the power gate to manual irrigation and seed an observable default power state.
4. **F-05, F-06, F-07** — source both tariffs from the catalog, remove the duplicate tool/always-on slice, and add a settlement ticket.
5. **F-08, F-09, F-10** — preserve verified mechanics, thread the run seed and re-run probes on stable storage.
