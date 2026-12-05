# 3 — Replacement sourcing (prompt 72)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

`buy_livestock` (`tools/livestock/livestock.ts:100` → `buyLivestock`
`registry-livestock-sales.ts:1704`): species canonicalised or
`UNKNOWN_SPECIES`; bees redirected; safe-integer head ≥ species minimum;
species cap checked unconditionally first (dairy cap 40,
`HERD_CAPACITY_CAPS` via `livestock-constants.ts#HERD_HOUSING_CAPS`), then
structure headroom (`checkHousingCapacity`, `engine/housing.ts:533`,
`HOUSING_FULL` l.70) and optional catalog facility capacity — all before cash
moves. Age honesty otherwise good: caller `ageDays/adult/bred` are
`ignoredArgs` (l.1816); age = catalog `purchase_age_days` (swine 180) / adult
maturity / growth-curve / feedlot wean-age derivation (l.1834-1863); price =
catalog `purchase_price_cents_per_head` (dairy 200000¢) + 3-day starter
feed/water at nominal value; per-head genetics records minted with catalog
dam-reference EPDs, unique purchase-sequence ids (l.2165-2192); retired-herd
stamps migrate to replacements (withdrawals always carry).

**DC-01 (High):** `lactationDay`/`lactating` are the exception —
`purchaseLactationDay` (`dairy-operations.ts:304`) returns the caller value
(clamped 0–305) when *either* flag is present, `buyLivestock` applies it at
the same fixed price on the new-herd branch (l.2108), and neither key appears
in `ignoredPurchaseArgs`. A buyer can start a fresh dairy herd at peak
lactation (DIM ~55) for the dry-heifer price. On the restock branch
(existing species herd) the computed value is **reported** in result data
(l.2245) but not applied — misleading echo. Related: caller `daysBred` is
accepted (l.1811) yet `bred=false` hardcoded (l.1864); it only seeds a
`forecastOnly` parturition row (l.2193) — data reports `bred:false` honestly,
but the deadline row invites misreading. Caller `counterpartyId` (l.2024)
forges the movement counterparty (standstill uses kind/date, so no gate
bypass — Low, DC-10) and caller `veterinaryCleared` (l.2000) can shed
retired-herd disease/quarantine stamps on migration (DC-10, Medium).
