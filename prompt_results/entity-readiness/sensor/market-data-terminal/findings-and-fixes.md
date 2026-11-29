# Findings and fixes — Market data terminal (`market_terminal`) — current-source re-audit

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 1 | 2 | 1 |

## MD-01 — Medium: Duplicate farm-wide terminal installs are not refused

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `buy_sensor` (`tools/registry/info-economy.ts:260-377`) has no one-per-farm guard for a `coverageAcres === null` device and allows `quantity` 1..10 (`:282-289`). Because `sensorNoiseMultiplier` multiplies active multipliers (`info-sensors.ts:167-173`), two terminals tighten price advice to 0.49 and three to 0.343 — beyond the single published 0.7 band — for extra cash but no new capability.
- **Exact fix:** Reject a second active `market_terminal` with `DUPLICATE_INSTALL` and `existingSensorId` before charging cash; keep quantity for other devices.
- **Positive regression:** A second terminal purchase returns `DUPLICATE_INSTALL` with no cash debit and price advice stays at the published 0.7 band.
- **Negative regression:** A first terminal is accepted, charged 12,000¢ once, and tightens price advice to 0.7.

## MD-02 — Low: Terminal benefit is not observable as a marginal band

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `get_advice` folds `marketSensorMultiplier` into an aggregated `fidelityMultiplier` (`info-advice.ts:462-486`); the read does not disclose which part of the band came from the terminal. `get_sensors`/`get_info_value` expose catalog accuracy but not the resulting price-advice error band attributable to the device.
- **Exact fix:** Publish `marketSensorMultiplier` and the pre/post-terminal price-advice band on the `get_advice topic='price'` result beside the existing fidelity multiplier.
- **Positive regression:** An agent can compare the published price band with and without an active terminal.
- **Negative regression:** The hidden engine price is never published; only the bounded noisy observation is.

## MD-03 — Low: Residual valuation depends on a public-kind alias

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `toSensorState` remaps `market_terminal` → public kind `imagery` (`info-records.ts:34-35`), and `sensorResidualCents:224-235` maps `imagery` → `market_terminal` → 12,000¢; `scoring.ts:236` prices that alias. The chain is correct today but couples NAV to an unrelated imagery alias.
- **Exact fix:** Key `sensorResidualCents` by `sensor.sensorId` (or carry the catalog id through `SensorState`) instead of the coarse public kind.
- **Positive regression:** A terminal bought for 12,000¢ contributes exactly 12,000¢ to NAV while active.
- **Negative regression:** No other device contributes the terminal residual.

## MD-04 — Verdict-level: Economic viability is not verifiable without an authorized probe

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** No fixed-seed dispatcher run, `bun test`, check chain or model provider was authorized. Source arithmetic proves the 12,000¢ debit, residual cap and the 100 bps sale-price cap, not a season-level return on the terminal.
- **Exact fix:** With authorization, run seed-7 365-day dispatcher seasons with and without the terminal, comparing price-signal error and net NAV.
- **Positive regression:** A reproducible season shows balanced postings and a measurable terminal-attributable fidelity gain.
- **Negative regression:** An identical seed produces a different NAV, or buying the terminal mints net value.

## Resolved / now-fixed (removed from open findings)

- **RESOLVED-S1 — Noise reduction authority is live and source-bound.** `marketSensorMultiplier:212-217` selects `market_terminal` devices with `fieldId = null` (farm-wide) and is applied only when `topic === 'price'` (`info-advice.ts:465-466`); no caller override reaches the multiplier. *(source-verified)*
- **RESOLVED-S2 — A terminal-derived signal reaches a real sale decision.** `market-advice.ts#adviceSalePriceMultiplier:439-456` caps a fresh price signal at `ADVICE_SALE_PRICE_CAP_BPS = 100` (`:68`) and `tools/registry/markets-tool-sell-spot.ts:570` applies it to the engine quote; hidden price is never published. *(source-verified)*
- **RESOLVED-S3 — Purchase and residual cannot mint NAV.** `buy_sensor` derives price from catalog cost (`info-economy.ts:321`) and `sensorResidualCents` prices the device at or below cost (`info-sensors.ts:219-235`, `scoring.ts:236`). *(source-verified)*

## Verdict-level limitation

No fixed-seed dispatcher run, `bun test`, check chain or model provider was authorized. Source arithmetic proves the 12,000¢ debit, residual cap and the 100 bps sale-price cap, not a season-level return on the terminal.
