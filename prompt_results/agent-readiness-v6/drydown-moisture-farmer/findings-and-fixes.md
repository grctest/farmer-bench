# Findings and fixes

Severity-ranked findings with exact fixes and regression scenarios.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V31-01 | Low | resolveAerationHumidity is an uncalled helper | engine/harvest-moisture.ts#resolveAerationHumidity:323; engine/storage-logistics.ts#storageAirForDay:213 |
| V31-02 | Low | Harvest moisture discount is preview-only | engine/harvest.ts#moistureDiscountCents:193; observability.ts:1771; logistics.ts:1982-1985 |
| V31-03 | Low | Moisture-source precedence in docs contradicts the live aeration path | engine/harvest-moisture.ts#resolveAerationHumidity:323-345; tools/registry/storage.ts#aerateStorage:983-995 |

## V31-01 — resolveAerationHumidity is an uncalled helper (Low)

**Evidence class:** source-verified

`resolveAerationHumidity` would let caller RH win over weather RH, but a whole-tree caller search finds only its definition. The live aeration path uses `storageAirForDay`, which ignores caller temperature/humidity overrides and uses seeded weather with a neutral fallback (storage-logistics.ts:208-243). No live caller-trust leak exists today; the seam is latent (source-verified).

**Fix:** Remove `resolveAerationHumidity` or make it delegate to `storageAirForDay` so future wiring cannot reintroduce caller RH dominance.

**Positive regression:** Aeration with caller `relativeHumidityPct:5` yields the same equilibrium moisture as without it.

**Negative regression:** If a future caller is wired to `resolveAerationHumidity`, a regression must assert `source === "weather"` and caller RH in `ignoredArgs`.

## V31-02 — Harvest moisture discount is preview-only (Low)

**Evidence class:** source-verified

`moistureDiscountCents` produces a per-point preview estimate explicitly labeled preview-only; cash dockage is computed by buyer terms and the scale ticket in `settle_elevator`/`sell_spot`. An agent summing preview and ticket dockage would double-count, but the source discloses this (source-verified).

**Fix:** Keep the `basis` string and add the same disclosure to the `sell_spot` response so both outlets describe the preview identically.

**Positive regression:** A wet lot sale posts exactly the ticket dockage, with `moistureDiscountPreviewCents` present but not posted.

**Negative regression:** A caller cannot pass a `moistureDiscountCents` argument to change posted cash; it must appear in `ignoredArgs`.

## V31-03 — Moisture-source precedence in docs contradicts the live aeration path (Low)

**Evidence class:** source-verified

The prompt asks to trace aeration with caller airflow/exchange/current weather. The live path accepts caller `airflowHours` and `exchangeRatePerHour` (storage.ts:989-990) but resolves humidity only from seeded weather (storage-logistics.ts:234). The unused helper documents the opposite precedence, so prose and live behavior can diverge (source-verified).

**Fix:** Document `storageAirForDay` as the single humidity authority and delete or deprecate the contradicting helper comment.

**Positive regression:** Weather RH changes equilibrium moisture; caller RH does not.

**Negative regression:** A stale doc link to `resolveAerationHumidity` must fail documentation validation.
