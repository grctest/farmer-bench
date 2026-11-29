# Findings and fixes — grain dry-down and moisture farmer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks). All evidence **source-verified**; no runtime probe.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V31-01 | Low | STILL OPEN | `resolveAerationHumidity` is a definition-only helper | `harvest-moisture.ts:323`; `storage-logistics.ts#storageAirForDay:213-243` |
| V31-02 | Low | STILL OPEN | Moisture discount preview disclosure not mirrored in `sell_spot` | `harvest.ts:193`; `observability.ts:1777`; `logistics.ts:1982-1983` |
| V31-03 | Low | STILL OPEN | Docs contradict the live humidity authority | `harvest-moisture.ts:323-345`; `storage.ts#aerateStorage:982` |
| V31-04 | Low | NEW | Dryer target/hours/max-moisture args rejected by closed validation schema | `storage.ts:624-642,1321-1325`; `registry.ts:594-631`; `input-schema-fallbacks.ts` (0 hits) |

## V31-01 — `resolveAerationHumidity` uncalled (Low, STILL OPEN)

**Evidence class:** source-verified. A whole-tree search finds only `harvest-moisture.ts:323`. The live path calls `storageAirForDay` (`storage.ts:988`, `storage-logistics.ts:213-243`) which resolves RH from seeded weather and reports caller RH in `ignoredArgs` (`:1018-1026`). No caller-trust leak exists today; the seam is latent.

**Fix:** Remove the helper or make it delegate to `storageAirForDay`.

**Positive regression:** Aeration with caller RH `5` yields the same equilibrium as without it. **Negative regression:** Any future caller wired to the helper asserts `source === 'weather'` and caller RH in `ignoredArgs`.

## V31-02 — Preview-only moisture discount (Low, STILL OPEN)

**Evidence class:** source-verified. `moistureDiscountCents` (`harvest.ts:193`) is a preview estimate; cash dockage comes from buyer terms/scale ticket. `observability.ts:1777` carries the explicit disclosure; `sell_spot` renames the field to `moistureDiscountPreviewCents` (`logistics.ts:1982-1983`) without that text, so an agent summing preview and ticket dockage can double-count.

**Fix:** Add the same preview-only disclosure to the `sell_spot` response.

**Positive regression:** A wet-lot sale posts exactly ticket dockage with the preview field present but unposted. **Negative regression:** A caller-supplied `moistureDiscountCents` cannot change posted cash.

## V31-03 — Humidity precedence contradiction (Low, STILL OPEN)

**Evidence class:** source-verified. Caller `airflowHours`/`exchangeRatePerHour` are accepted (`storage.ts:994-995`) but RH is resolved only from seeded weather (`storage-logistics.ts:230-237`); the unused helper documents the opposite precedence.

**Fix:** Document `storageAirForDay` as the sole RH authority; delete or deprecate the helper comment.

**Positive regression:** Weather RH changes equilibrium, caller RH does not. **Negative regression:** A stale doc link to the helper fails documentation validation.

## V31-04 — Dryer target/hours rejected by schema (Low, NEW)

**Evidence class:** source-verified. `dryBatch` reads `targetMoisturePct` (`storage.ts:624-626`) and `availableHours` (`:638-642`); `estimateStorage` reads `maxMoisturePct` (`:1321-1325`). None of these keys occurs in `input-schema-fallbacks.ts` or `registry.ts`, so the generated closed `validationInputSchema` (`registry.ts:594-631`, `tool-validation.ts:59-68`, `dispatcher.ts:1291`) rejects them; the handler falls back to profile-derived safe targets and provisional hours. This blocks caller-directed batch sizing/target moisture but keeps engine-derived safe defaults.

**Fix:** Add the three keys to `schemaWithExtraArgs('manage_storage', 'storage', {...})` in `storage.ts`, with numeric bounds mirroring the handler.

**Positive regression:** `manage_storage action=dry_batch` with `targetMoisturePct:14` and `availableHours:8` validates and plans capacity-limited drying. **Negative regression:** Out-of-range values fail `validateToolArgs` before the handler, with no lot mutation.
