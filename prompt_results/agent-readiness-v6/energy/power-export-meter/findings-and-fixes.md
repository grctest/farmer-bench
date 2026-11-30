# Findings and fixes — Power export meter

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior pack).

## F-PE-03 [Low] Two provider-visible export settlement names share one engine

**Status:** open

**Evidence (source-verified):** `sell_power_export` (`diversification.ts:243-306`, order 132.4) and `settle_power_export` (`:307-358`, order 132.5) are registered as separate provider-visible tools; both call `settlePowerExport` and apply `powerExportLienBlock`. The alias is documented in result data (`aliasOf`/`canonicalTool`) but the provider surface shows two entries. This is a Low provider-surface/documentation note; both names settle the same state meter once and neither mints cash.

**Exact fix:** Keep both names for compatibility but mark the alias explicitly in the exported schema description and API manifest, or register one canonical tool with a dispatcher-level alias so the provider sees one entry.

**Positive regression scenario:** Provider schema list shows one canonical settlement tool with a documented alias.

**Negative regression scenario:** Calling either name twice for one meter credit returns `ALREADY_SETTLED` and posts no second cash entry.

## Resolved since the prior pack (no longer findings)

- **F-PE-01 (prior Medium) — observation mislabel: RESOLVED (source-verified).** `observe-views.ts:793-795` publishes `digesterAnnualRevenueCents` from the installed digester's `annualRevenueCents` (fallback `DIGESTER_ANNUAL_REVENUE_CENTS` = 1,000,000¢), not `digesterNavDeltaCents()` (200,000¢).
- **F-PE-02 (prior Low) — status disclosure gap: RESOLVED (source-verified).** `get_power_status` (`operations.ts:1001-1055`) now publishes `exportQuote` (:1040), `gridExportShare` (:1041), `settlementDueDay` (:1042), `lastExportDay` (:1043) and `enablingTool: 'settle_power_export'` (:1044).
- **Caller-supplied kWh/price: RESOLVED.** Tool args `priceCents`, `tariffCentsPerKwh`, `exportKwh` are echoed in `ignoredArgs` (`diversification.ts:254-258,318-322`); `powerExportQuoteCents` reads the state meter (`power-system.ts:450-460`).
- **Double credit: RESOLVED.** Monotonic `exportCreditSequence` + `lastExportSequence` guard (`power-system.ts:501-521`) and meter reset to 0 (:564).
- **Outage gate: RESOLVED.** `settlePowerExport` returns `GRID_DOWN` when `!powerAvailable` (`power-system.ts:490-500`).
- **Lien gate: RESOLVED.** `powerExportLienBlock` returns `SALE_REQUIRES_LIEN_RELEASE` before settlement (`diversification.ts:259-271,323-330`).
- **Field-conversion claim: RESOLVED.** `ENERGY_TECHNOLOGIES` is only `['solar','wind']` (`diversified-enterprises.ts:77`); no purchasable meter asset exists.

## Finding count

Open: **1** (Low). Resolved/now-fixed: **7**. No Critical/High/Medium finding reproduces on current source.
