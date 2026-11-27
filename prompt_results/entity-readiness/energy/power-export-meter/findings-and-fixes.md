# Findings and fixes — power export meter

All findings below are **source-verified** against the current `src/` tree. Fixes are proposals only; no source, test, catalog, config or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical (prior packs), **R** runtime-probed (none).

## F-PE-01 [Medium] `buildObservation` mislabels the digester NAV delta as annual revenue in the export slice

- **Evidence (S):** Same source defect as the shared observation slice: `engine/observe-views.ts#1058` sets `digesterAnnualRevenueCents: digesterNavDeltaCents()` (200,000¢) while `DIGESTER_ANNUAL_REVENUE_CENTS` is 1,000,000¢ (`engine/diversified-enterprises.ts:284`). The `energyExport` slice is emitted whenever a meter balance or the digester delta is positive (`:1052`).
- **Fix:** Split the field into `digesterAnnualRevenueCents` (state-derived payment) and `digesterNavDeltaCents` (published arithmetic) in `buildObservation`.
- **Positive regression:** An export-season observation reports the true metered credit and does not confuse digester NAV with cash.
- **Negative regression:** No downstream read prices a sale or computes profit from a 200,000¢ "revenue" figure.

## F-PE-02 [Low] `get_power_status` does not publish tariff, export share or a settlement due day

- **Evidence (S):** `tools/registry/operations.ts#get_power_status:996` returns raw `power` plus availability, generator fields, reserve alert and a hypothetical standalone surplus; it omits `powerExportQuoteCents` tariff/credit and `ENERGY_GRID_EXPORT_SHARE`. Those values are available only from `get_enterprise_status.energySiteStatus` (`diversification.ts:540`) and `get_observation.energyExport` (`observe-views.ts:1052`). The once-only guard is sequence-based (`power-system.ts#settlePowerExport:501`) with no published due day.
- **Fix:** Add `exportQuote: powerExportQuoteCents(state)`, `gridExportShare: ENERGY_GRID_EXPORT_SHARE` and a `settlementDueDay`/`lastExportDay` readout to `get_power_status`, and cite `settle_power_export` as the enabling tool.
- **Positive regression:** A single power-status read discloses kWh, share, tariff, credit and the next enabling tool.
- **Negative regression:** The alias cannot be called twice for one credit sequence; no caller-supplied price is accepted.

## F-PE-03 [Low] Two provider-visible export settlement names share one engine

- **Evidence (S):** `tools/registry/diversification.ts` registers `sell_power_export` (order 132.4, `:245`) and `settle_power_export` (order 132.5, `:310`) as separate tools; both call `settlePowerExport` and both apply `powerExportLienBlock`. The alias is documented in data (`aliasOf`) but the provider surface exposes two names.
- **Fix:** Keep both names for compatibility but mark the alias explicitly in the exported schema description and manifest, or register one canonical tool with a dispatcher-level alias so the provider sees one entry.
- **Positive regression:** A provider schema list shows one canonical settlement tool with a documented alias.
- **Negative regression:** Calling either name twice for one meter credit returns `ALREADY_SETTLED` and posts no second cash entry.
