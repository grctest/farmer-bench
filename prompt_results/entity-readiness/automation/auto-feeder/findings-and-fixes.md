# Findings and fixes — auto feeder (`auto_feeder`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: Purchase gates (`SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`), `AUTO-ASSET-<n>` ids, single cash/equipment posting, `AUTO_FEED_KG_PER_HEAD = 2` draw, 3 kW power gate, service at 180,000¢ and Night upkeep are live at source. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **AF-01 (Low, profile symbols in a leaf module) — RESOLVED:** `automation-profiles.ts` owns `AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES`; all published values match the brief.
- **AF-02 (Medium, "test-only callers" claim) — RESOLVED:** `automationServiceObservation`/`automationAssetConditionAlerts` are called live by `operations.ts#get_automation_status` and `observe-views.ts`; `lowGeneratorReserveAlert` by `get_power_status` and `observe-views.ts`.
- **AF-03 (`applied` counts no-op notes as applied) — RESOLVED:** `automation.ts:624,668` now sets `applied: outcome.didWork`; `executeAutomationAsset:155-167` computes `didWork` against `NO_OP_EFFECT_CODES`.
- **AF-04 (unbound feeder targets every herd) — RESOLVED:** `automation-effects.ts#autoFeed:76-88` returns `AUTOMATION_NO_HERD` with enabling tool `set_automation` when `linkedId` is undefined or empty.
- **A-F1/A-F2/A-F3 — RESOLVED:** `operations.ts:1067` publishes `generatedKwh` through `schemaWithExtraArgs`; worn-out alerts name `service_automation`; `sellAutomationAsset` is live at `operations.ts:932`.
- **Stale "condition never decays" — RESOLVED:** `useAutomationAsset` is called from `automation.ts:164` and worn assets stop being returned by `assetForRule`.

## Verified as current (not findings)

Purchase gates (`SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`), `AUTO-ASSET-<n>` ids, single cash/equipment posting, `AUTO_FEED_KG_PER_HEAD = 2` draw, 3 kW power gate, service at 180,000¢ and Night upkeep are live at source.
