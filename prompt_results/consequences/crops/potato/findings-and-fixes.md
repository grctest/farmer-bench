# Findings and fixes — potato

## Resolved since prior audit

No prior `prompt_results/` for potato were found; nothing to reconcile.

## Findings

### T1 [INVALIDATED] (Medium) — Root lots can never clear their wet-holding clock

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/drying.ts:119` (`clearWetClockIfDry`), which only clears for
  `handling_class === 'grain' || 'oilseed'` (`drying.ts:126`–`134`); potato's profile is `root`
  with `safe_storage_moisture_pct: null` (`grain-handling.json:270`–`289`).
- Why it matters: a potato lot keeps `wetHoldingHours`/`wetHoldingLimitHours` indefinitely, so Night
  shrink keeps charging wet-bin spoilage even after a proper cure and cool-down. The catalog's root
  storage (4–10 °C, 90–95% RH) is never consulted by the clearing predicate.
- Fix: extend `clearWetClockIfDry` to root/produce profiles using their temperature/RH limits, or
  clear the clock on a successful cure/cellar-temperature check.
- Positive regression: a cured lot at 7 °C / 92% RH clears its wet clock.
- Negative regression: a lot at 25 °C / 95% RH keeps the clock.
- **Invalidated:** `wetHoldingClockAtHarvest` refuses to stamp a clock when the handling profile has no safe-storage moisture (`drying.ts:1275-1283`), and potato's profile publishes `safe_storage_moisture_pct: null` (`grain-handling.json:269-290`); both stamping sites (`crop-completion-harvest.ts:1491-1509`, `tools/registry/storage.ts:2127-2158`) therefore leave potato lots without `wetHoldingHours`, so there is no clock to clear. Root/produce holding is priced instead by `produceHoldingLoss` (`crop-quality.ts:753-801`) and `postharvestProduceGrade`. The grain/oilseed filter in `clearWetClockIfDry` is real, but it has no potato consequence.

### T2 — Catalog water peak `tuber bulking` maps to `tuber_initiation_bulking` at flowering (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:272` (`potato && stage === 'flowering' →
  tuber_initiation_bulking`), catalog `potato.json:70` (`water_sensitivity_peak: "tuber bulking"`).
- Why it matters: the harsher 1.25 Ky is applied at flowering (tuber initiation), while the catalog
  names bulking. If bulking is the true peak, the calibrated band is applied to the wrong stage.
- Fix: map the grain-fill/bulking machine stage to a `tuber_bulking` Ky key, or correct the catalog
  peak with provenance.
- Positive regression: withhold water at bulking and assert the 1.25 band applies.
- Negative regression: withhold water at emergence and assert the 1.1 overall band.
- **Re-verified:** the stage guard is at `yield.ts:272-273` (the report cited `:272`) and
  `WATER_STRESS_KY.potato` at `yield.ts:199`; the catalog peak is `potato.json:70`. (source-verified)

### T3 — Hundredweight lots flow through bushel-named settlement parameters (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/elevator.ts:916`, `:1034`.
- Why it matters: potato is priced per cwt at 1,200¢/cwt, but the parameters are
  `quantityBu`/`priceCentsPerBu`.
- Fix: rename to unit-neutral names or pass an explicit unit.
- Positive regression: settle 550 cwt at 1,200¢/cwt and assert the cwt product.
- Negative regression: assert no bushel conversion is applied.
- **Re-verified:** `buildSettlementTicket` still takes `quantityBu`/`priceCentsPerBu` (`elevator.ts:916-920`) and `settlementTicketForLot` forwards them unchanged (`elevator.ts:1034-1042`); the arithmetic is a plain quantity × price, so only the names are wrong. (source-verified)
- **Improved fix:** do not rename the public parameters (dozens of callers across grains would churn); add an optional `unit?: string` (default `'bu'`) to `SettlementTicketInput`, echo it on the ticket, and keep the multiplication unchanged. Regression: a potato ticket reports `unit: 'cwt'` with the same net cents; a corn ticket stays `'bu'` bit-identical.

## New findings (enhancement pass)

### NEW-01 — Potato is valued at the 0.8 spot fallback at harvest but hard-gated from sale without a contract (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `crop-completion-harvest.ts:734-747` (contract factor 0.8 via
  `contractSettlementMode`), `timing-curves.ts:1069-1090` (`CONTRACT_SALE_STRICT_CROPS` contains
  potato; `contractSaleMode` returns `no_contract`), `market-sale-paths.ts:566-593` (the refusal is
  applied inside `settledLotPriceCents` for every outlet).
- Why it matters: without an open buyer contract a harvested potato lot is booked at 0.8× spot, but
  the shared settlement path refuses the same lot - `settledLotPriceCents` returns `no_contract`
  with `enablingTool: sign_forward_contract`. The harvest comment "no contract premium, no hard
  gate" is false for the two strict crops (potato, pumpkin). The agent holds a valued lot that
  cannot settle until it signs a contract, and the advertised fallback price is unreachable.
- Fix: either drop potato from `CONTRACT_SALE_STRICT_CROPS` so the priced 0.8 fallback is sellable,
  or keep the strict gate and stop applying the 0.8 harvest factor (value the lot only once a
  contract exists). Pick one authority; do not leave both.
- Positive regression: harvest potato with no contract -> the lot sells at 0.8× spot through the
  shared outlet path, and the ticket shows the fallback.
- Negative regression: a sample-grade potato lot is still refused everywhere, and with a signed
  contract the full contract band applies exactly once.

## Enhancement pass summary

| Finding | Disposition | Fix assessment |
|---|---|---|
| T1 | Invalidated - potato lots never carry a wet-holding clock, so there is nothing to clear | Wrong target (no clock exists) |
| T2 | Confirmed (Low); line corrected to `yield.ts:272-273` | Valid as written |
| T3 | Confirmed (Low); naming-only, arithmetic correct | Needs improvement (see Improved fix) |
| NEW-01 | New (Medium) | - |
