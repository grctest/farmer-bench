# Findings and fixes - solar/wind electricity

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F53-1 - Energy installation can be sold as an ordinary structure while the site keeps earning
- `src/farmbench/tools/registry/structures.ts#structureInUse` (`:55-140`) has no branch for energy-site or digester structure ids.
- `src/farmbench/tools/registry/structures.ts#sell_structure` therefore sells the `EnergySite` structure (resale 60% of capital, `diversified-enterprises.ts:764`) for cash.
- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` reads `structureById.get(site.id)` and defaults a missing structure to condition 100 (`:897-898`), so revenue continues; the decommission payable also remains until `retire_enterprise`.
- Effect: double realization of the asset (structure cash + continued revenue) with the liability still on the books.
- Fix: in `structureInUse`, refuse ids in `state.extendedSystems.diversified.energySites`/`digesters` with `enablingTool: 'retire_enterprise'`.

### F53-2 - Settlement pays a full 365-day season regardless of installation day
- `ENERGY_SETTLEMENT_DAYS = 365` (`diversified-enterprises.ts:280`); `settle_energy_contracts` sums days 1..365 (`diversification.ts:270-279`; fallback `:882`) and keys once per site-year (`:954`).
- A site converted on day 364 can settle immediately for a whole year of solar/wind resource.
- Fix: prorate by elapsed days since `site.installedDay`, or require the site to have been installed for the settlement window.

## Low

### F53-3 - Weather failure silently falls back to clear-sky curve
- `diversification.ts#regimeWeatherForDay` (`:60-74`) catches and returns `undefined`, and `energySeasonSolarMjTotal` substitutes `fallbackClearSkySolarMj` (`diversified-enterprises.ts:826-839`) without disclosure.
- Fix: carry a `weatherSource: 'state' | 'fallback'` flag into the settlement data.

### F53-4 - Manual-only annual settlement with no due notice
- Only the `settle_energy_contracts` tool calls `settleEnergyContracts`; no Night/lifecycle caller and no alert exists (the shortfall note is document-only, `:1041-1063`).
- Fix: raise a settlement-due alert/notice with `enablingTool: 'settle_energy_contracts'`.

### F53-5 - Energy capital posted to `equipment` while the asset is a structure
- `convertFieldToEnergy` (`:713-722`) debits `equipment`; the asset is a structure worth 60% of capital.
- Fix: debit a structures/energy-asset account.

### F53-6 - Two price authorities (contract literal vs catalog tariff)
- `ENERGY_ECONOMICS` is a code literal (`:83-91`) while settlement prices at `catalogPowerPrices().buyCentsPerKwh` (`:905`).
- Fix: move the contract rates into the catalog or document the difference.

## Passing checks (no finding)

- `convertFieldToEnergy` is a real mutation with ledger postings and once keys (`:639-801`).
- Decommission is a booked payable, discharged once by `retire_enterprise` (`:1350-1445`, `diversification.ts:644-707`).
- Solar radiation and wind readings have live settlement callers (`diversification.ts:270-279`).
- Caller price/quantity keys ignored on export (`diversification.ts:105-107`).
- Export share prevents double payment of the same kWh (`diversified-enterprises.ts:906-926`, `:1006-1008`).
