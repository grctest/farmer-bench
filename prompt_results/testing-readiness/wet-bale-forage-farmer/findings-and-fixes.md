# Findings and fixes — wet-bale forage farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source, test, config, golden, prompt or `lat.md/` file changed; no live provider invoked.

## Open findings

### F-1 — MEDIUM — routine forage spoilage has no balanced loss posting (`S`)

`advanceForageNight` computes `lossKg` and calls `consumeInventoryQuantity` (`engine/forage.ts:465-475`), but the only ledger postings in the file are the bale cost (`:314`) and combustion loss (`:510-526`). Spoilage reduces NAV through lot value (`scoring.ts:540-543`) without hitting P&L.
**Fix:** post a balanced `losses` debit / `inventory` credit for `lossKg × lot.valueCentsPerKg` in the spoilage branch, reusing the combustion helper; skip when `lossKg === 0` so quiet nights keep their hash. Add a regression asserting ledger balance and NAV/P&L parity for a field-stack lot.

### F-2 — MEDIUM — wet-baling refusal and combustion notice carry no enabling tool (`S`)

`baleForage` returns `WET_BALING_COMBUSTION_RISK` (`forage.ts:665-667`) and combustion emits `FORAGE_COMBUSTION` (`:528-540`), but neither attaches a structured `enablingTool`; `forageAlerts` alerts (`:1145-1202`) also have only id/message/severity, and `noticeEnablingTool`'s map has no forage codes (`observe-alerts.ts:2214-2318`). The remedy stays undiscoverable in the 200-name tool slice.
**Fix:** add `FORAGE_COMBUSTION`/wet-code entries to `NOTICE_TOOL_BY_CODE` (e.g. `manage_forage`, `sell_forage`) and validate with `validateRegisteredToolReference`.

### F-3 — LOW — replacement feed cost is indirect, not a posted line (`S`)

Spoilage/combustion reduce the on-farm `hay` inventory lot (`forage.ts:473-475,505-507`); no separate feed purchase is posted, so the barn-cost offset is realized through inventory rather than a named account.
**Fix:** document in `lat.md/crops.md#Forage enterprise` that the offset runs through reduced feed inventory; do not invent a posting without comparability review.

## Now-fixed (prior findings resolved in current source)

- **Free outdoor storage — FIXED.** Field stack applies 4%/month ×1.6 wet multiplier (`forage.ts:101-106,461-463`), a 25,000 kg capacity cap (`:115-122`), a severe-moisture refusal (`:665-667`) and a capped nightly combustion draw (`:481-543`), all on a live Night caller (`labor-system.ts:15,693`). Verified `S`,`R`.
- **Rain-driven moisture — FIXED.** `advanceCuring` uses `dailyWeather` so rain raises windrow moisture and damages quality (`forage.ts:401-415`). Verified `S`.

## Regression-safe behaviour confirmed

- Storage rates published as constants and applied per Night `R`.
- Severe-moisture refusal and persisted combustion risk `S`,`R`.
- Combustion removes at most 20%/night with a balanced posting `S`.
- Quantity math floored and capped by both lots `S`.
