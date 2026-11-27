# Findings and fixes — wet-bale forage farmer

Severity-ranked, source-verified defects for the storage-physics lens. "High" = a caller can avoid a documented loss or mint value; "Medium" = real accounting/wiring defect; "Low" = evidence note. Proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified; no live provider was invoked; no runtime probe was run** (filesystem `EIO` in the audit window).

---

## Critical

None. Storage loss, moisture-driven combustion and quality downgrade are all live Night mechanics with real callers.

---

## High

None source-verified. The field stack's 4%/month loss with a 1.6× wet multiplier, capped capacity, 25% wet-moisture valuation factor and combustion draw defeat free outdoor storage.

---

## Medium

### FB-1 — Routine forage spoilage reduces inventory value without a balanced loss posting
- **Evidence:** `src/farmbench/engine/forage.ts:465-475` computes `lossKg` and calls `consumeInventoryQuantity(inventory, held.id, lossKg)`; the only `postLedgerEntry` calls in the file are at `:314` (bale cost) and `:510` (combustion loss). By contrast combustion posts `losses`/`inventory` at `:510-526`. NAV reads `lot.valueCents` (`scoring.ts:540-543`), so the loss reaches NAV but not P&L.
- **Where:** `src/farmbench/engine/forage.ts:451-475,510-526`; `src/farmbench/engine/storage-logistics.ts:481-510`; `src/farmbench/engine/scoring.ts:540-543`.
- **Proposed fix:** post a balanced `losses` debit / `inventory` credit for `lossKg × lot.valueCentsPerKg` in the spoilage branch, reusing the combustion helper's memo/entries pattern; skip the posting when `lossKg === 0` so a quiet night keeps its hash. Add a regression asserting ledger balance and that NAV and P&L move together for a field-stack lot.

### FB-2 — Severe-moisture refusal and combustion notice are not surfaced through a named enabling tool in observation
- **Evidence:** `baleForage` returns `WET_BALING_COMBUSTION_RISK` (`forage.ts:665-667`) and combustion emits `FORAGE_COMBUSTION` (`:528-540`) with recovery prose, but no enabling-tool field is attached in this module; `forageAlerts` (`forage.ts:373+`) is the alert source. [[lat.md/crops.md#Forage enterprise]] says `forageAlerts` feeds `buildObservation`.
- **Where:** `src/farmbench/engine/forage.ts:373-415,528-540,665-667`.
- **Proposed fix:** attach `enablingTool: 'manage_forage'` (and `sell_forage` where relevant) to these alerts/notices so the prompt's 200-name tool slice front-loads the remedy, and validate the reference with `validateRegisteredToolReference`.

---

## Low

### FB-3 — "Replacement feed cost" is an indirect effect, not a posted line item
- **Evidence:** spoilage and combustion reduce the `hay` inventory lot (`forage.ts:473-475,505-507`); no separate feed replacement purchase is posted by this seam. [[lat.md/crops.md#Forage enterprise]] describes the provenance lot plus ordinary `hay` lot as deliberate so ration paths consume the same inventory.
- **Proposed fix:** document in [[lat.md/crops.md#Forage enterprise]] that the barn-saving offset is realized through reduced on-farm feed inventory rather than a dedicated ledger account; do not invent a posting without a comparability review.

---

## What held (regression-safe behavior)

- `FORAGE_STORAGE` rates are published constants and are applied per Night: barn 0.5%, field 4%, bag 1.5%, bunker 2.5% monthly (`forage.ts:101-106,461-463`).
- Rain drives windrow moisture: `advanceCuring` uses `dailyWeather` with `precipMm > 1` adding 9 moisture points and 6 quality points of damage (`forage.ts:401-423`; `weather.ts:319`).
- Severe-moisture baling is refused with `WET_BALING_COMBUSTION_RISK`; wet-not-severe bales carry a persisted `combustionRiskPct` (`forage.ts:124-130,665-667,766-775`).
- A combustion hit removes at most 20% in one night and posts a balanced loss with a deduplicated `FORAGE_COMBUSTION` notice (`forage.ts:477-543`).
- `advanceForageNight` has a live caller in `runNightDomainPasses` (`labor-system.ts:15,693`); `advanceStoredCropQuality` has a live caller in the agronomy Night pass (`agronomy.ts:36,1599`).
- Quantity math is floored and capped by both the forage lot and the held inventory lot (`forage.ts:465-475,497-503`).
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed.
