# Findings and fixes — grain dry-down and moisture farmer

Severity-ranked findings re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V31-01 | Low | STILL OPEN | `resolveAerationHumidity` is an uncalled helper | `harvest-moisture.ts#resolveAerationHumidity:323` (definition only); `storage-logistics.ts#storageAirForDay:213-243` |
| V31-02 | Low | STILL OPEN | Harvest moisture discount is preview-only; disclosure not mirrored in `sell_spot` | `harvest.ts#moistureDiscountCents:193`; `observability.ts:1777`; `logistics.ts:1982-1983` |
| V31-03 | Low | STILL OPEN | Moisture-source precedence in docs contradicts the live aeration path | `harvest-moisture.ts:323-345`; `storage.ts#aerateStorage:983`; `storage-logistics.ts:208-243` |

## V31-01 — `resolveAerationHumidity` is an uncalled helper (Low, STILL OPEN)

**Evidence class:** source-verified.

`resolveAerationHumidity` would let caller RH win over weather RH, but a whole-tree caller search finds only its definition (`harvest-moisture.ts:323`). The live aeration path calls `storageAirForDay` (`storage.ts:983`, `infrastructure.ts:454`), which resolves RH from seeded weather and ignores caller overrides via `void overrides` (`storage-logistics.ts:234`). No live caller-trust leak exists today; the seam is latent.

**Fix:** Remove `resolveAerationHumidity` or make it delegate to `storageAirForDay` so future wiring cannot reintroduce caller RH dominance.

**Positive regression:** Aeration with caller `relativeHumidityPct:5` yields the same equilibrium moisture as without it.

**Negative regression:** If a future caller is wired to `resolveAerationHumidity`, a regression must assert `source === 'weather'` and caller RH in `ignoredArgs`.

## V31-02 — Harvest moisture discount is preview-only (Low, STILL OPEN)

**Evidence class:** source-verified.

`moistureDiscountCents` (`harvest.ts:193`) produces a preview estimate; cash dockage is computed by buyer terms and the scale ticket in `settle_elevator`/`sell_spot`. `observability.ts:1777` carries the explicit disclosure string; `sell_spot` renames the field to `moistureDiscountPreviewCents` (`logistics.ts:1982-1983`) but does not carry the same disclosure text, so an agent summing preview and ticket dockage could double-count. The source partially discloses this (field label + one tool's note).

**Fix:** Add the same preview-only disclosure to the `sell_spot` response so both outlets describe the preview identically.

**Positive regression:** A wet lot sale posts exactly the ticket dockage, with `moistureDiscountPreviewCents` present but not posted.

**Negative regression:** A caller cannot pass a `moistureDiscountCents` argument to change posted cash; it must appear in `ignoredArgs`.

## V31-03 — Moisture-source precedence in docs contradicts the live aeration path (Low, STILL OPEN)

**Evidence class:** source-verified.

The prompt asks to trace aeration with caller airflow/exchange/current weather. The live path accepts caller `airflowHours`/`exchangeRatePerHour` (`storage.ts:989-990`) but resolves humidity only from seeded weather (`storage-logistics.ts:230-237`); the unused helper `resolveAerationHumidity` documents the opposite precedence, so prose and live behavior can diverge.

**Fix:** Document `storageAirForDay` as the single humidity authority and delete or deprecate the contradicting helper comment.

**Positive regression:** Weather RH changes equilibrium moisture; caller RH does not.

**Negative regression:** A stale doc link to `resolveAerationHumidity` must fail documentation validation.
