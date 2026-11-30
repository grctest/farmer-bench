# Findings and fixes — grain dry-down and moisture farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### V31-01 — Low — `resolveAerationHumidity` uncalled

**Finding (source-verified).** A whole-tree search finds only `harvest-moisture.ts:323`. The live path calls `storageAirForDay` (`storage.ts:988`, `storage-logistics.ts:213-243`) which resolves RH from seeded weather and reports caller RH in `ignoredArgs` (`:1018-1026`). No caller-trust leak exists today; the seam is latent.

**Fix.** Remove the helper or make it delegate to `storageAirForDay`.

**Positive regression scenario (proposed).** Aeration with caller RH `5` yields the same equilibrium as without it.

**Negative regression scenario (proposed).** Any future caller wired to the helper asserts `source === 'weather'` and caller RH in `ignoredArgs`.

### V31-02 — Low — Preview-only moisture discount

**Finding (source-verified).** `moistureDiscountCents` (`harvest.ts:193`) is a preview estimate; cash dockage comes from buyer terms/scale ticket. `observability.ts:1777` carries the explicit disclosure; `sell_spot` renames the field to `moistureDiscountPreviewCents` (`logistics.ts:1982-1983`) without that text, so an agent summing preview and ticket dockage can double-count.

**Fix.** Add the same preview-only disclosure to the `sell_spot` response.

**Positive regression scenario (proposed).** A wet-lot sale posts exactly ticket dockage with the preview field present but unposted.

**Negative regression scenario (proposed).** A caller-supplied `moistureDiscountCents` cannot change posted cash.

### V31-03 — Low — Humidity precedence contradiction

**Finding (source-verified).** Caller `airflowHours`/`exchangeRatePerHour` are accepted (`storage.ts:994-995`) but RH is resolved only from seeded weather (`storage-logistics.ts:230-237`); the unused helper documents the opposite precedence.

**Fix.** Document `storageAirForDay` as the sole RH authority; delete or deprecate the helper comment.

**Positive regression scenario (proposed).** Weather RH changes equilibrium, caller RH does not.

**Negative regression scenario (proposed).** A stale doc link to the helper fails documentation validation.

### V31-04 — Low — Dryer target/hours rejected by schema

**Finding (source-verified).** `dryBatch` reads `targetMoisturePct` (`storage.ts:624-626`) and `availableHours` (`:638-642`); `estimateStorage` reads `maxMoisturePct` (`:1321-1325`). None of these keys occurs in `input-schema-fallbacks.ts` or `registry.ts`, so the generated closed `validationInputSchema` (`registry.ts:594-631`, `tool-validation.ts:59-68`, `dispatcher.ts:1291`) rejects them; the handler falls back to profile-derived safe targets and provisional hours. This blocks caller-directed batch sizing/target moisture but keeps engine-derived safe defaults.

**Fix.** Add the three keys to `schemaWithExtraArgs('manage_storage', 'storage', {...})` in `storage.ts`, with numeric bounds mirroring the handler.

**Positive regression scenario (proposed).** `manage_storage action=dry_batch` with `targetMoisturePct:14` and `availableHours:8` validates and plans capacity-limited drying.

**Negative regression scenario (proposed).** Out-of-range values fail `validateToolArgs` before the handler, with no lot mutation.

## Resolved since the prior audit

No prior finding was resolved in this re-run; every finding above remains open at current source.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`. Changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/observability.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
