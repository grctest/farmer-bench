# Findings and fixes — power export meter

All findings below are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **S** source-verified, **C** committed-artifact, **H** historical (prior packs), **R** runtime-probed (none).

## F-PE-01 [Medium] Observation mislabels the digester NAV delta as annual revenue in the export slice

- **Evidence (S):** `src/farmbench/engine/observe-views.ts:1064-1071` emits `energyExport` whenever a meter balance or the digester delta is positive and sets `digesterAnnualRevenueCents: digesterNavDeltaCents()` (200,000¢, from `engine/diversified-enterprises.ts:899-904`), while `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000¢` (`:284`) is published correctly by `get_enterprise_status.digesterStatus` (`tools/registry/diversification.ts:586-587`).
- **Fix:** Split the field into `digesterAnnualRevenueCents` (state-derived payment) and `digesterNavDeltaCents` (published arithmetic) in `buildObservation`.
- **Positive regression:** An export-season observation reports the true metered credit and does not conflate digester NAV with cash revenue.
- **Negative regression:** No downstream read prices a sale or computes profit from a 200,000¢ "revenue" figure.

## F-PE-02 [Low] `get_power_status` does not publish tariff, export share or a settlement due day

- **Evidence (S):** `src/farmbench/tools/registry/operations.ts:996-1045` returns raw `power` plus availability, generator/switch fields, low-reserve alert and a hypothetical standalone surplus; it omits `powerExportQuoteCents` tariff/credit and `ENERGY_GRID_EXPORT_SHARE`. Those values appear only in `get_enterprise_status.energySiteStatus` (`diversification.ts:558-562`) and `get_observation.energyExport` (`observe-views.ts:1063-1071`). `settlePowerExport` uses a credit-sequence guard (`power-system.ts:501-521`) with no published due day.
- **Fix:** Add `exportQuote: powerExportQuoteCents(state)`, `gridExportShare: ENERGY_GRID_EXPORT_SHARE` and a `settlementDueDay`/`lastExportDay` readout to `get_power_status`, citing `settle_power_export` as the enabling tool.
- **Positive regression:** One power-status read discloses kWh, share, tariff, credit and the next enabling tool.
- **Negative regression:** No caller-supplied price is accepted and the alias cannot settle one credit sequence twice.

## F-PE-03 [Low] Two provider-visible export settlement names share one engine

- **Evidence (S):** `src/farmbench/tools/registry/diversification.ts` registers `sell_power_export` (order 132.4, `:243-306`) and `settle_power_export` (order 132.5, `:307-350`) as separate provider-visible tools; both call `settlePowerExport` and apply `powerExportLienBlock`. The alias is documented in result data (`aliasOf`/`canonicalTool`) but the provider surface shows two entries.
- **Fix:** Keep both names for compatibility but mark the alias explicitly in the exported schema description and manifest, or register one canonical tool with a dispatcher-level alias so the provider sees one entry.
- **Positive regression:** Provider schema list shows one canonical settlement tool with a documented alias.
- **Negative regression:** Calling either name twice for one meter credit returns `ALREADY_SETTLED` and posts no second cash entry.

## Resolved since prior packs (no longer findings)

- **Caller-supplied kWh/price:** `sell_power_export`/`settle_power_export` ignore `priceCents`, `tariffCentsPerKwh` and `exportKwh` and echo them in `ignoredArgs` (`diversification.ts:254-258,318-322`); `powerExportQuoteCents` reads the state meter (`power-system.ts:441-461`).
- **Double credit:** monotonic `exportCreditSequence` plus `lastExportSequence` guard (`power-system.ts:501-521`) and meter reset to 0 after settlement (`:564`).
- **Outage gate:** `settlePowerExport` returns `GRID_DOWN` when `!powerAvailable` (`:490-500`).
- **Lien gate:** `powerExportLienBlock` returns `SALE_REQUIRES_LIEN_RELEASE` before settlement (`diversification.ts:259-271,323-330`).
- **Field-conversion claim:** `ENERGY_TECHNOLOGIES` is only `['solar','wind']`; no purchasable meter asset exists.
