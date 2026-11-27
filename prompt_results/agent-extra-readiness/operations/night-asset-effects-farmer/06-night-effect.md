# Stage 6 — Night effect

## Question

Does `applyAutomationEffect` apply the effect exactly once per night, through real seams rather than a notice alone?

## Intended contract (docs)

`lat.md/scheduler.md#Capital automation` (line 61): `applyAutomationEffect` applies real Night effects for every asset kind — feed delivery, egg collection, milking-clock completion, manure scraping, ventilation, pivot uniformity, wet-grain drying, camera monitoring and generator standby — through existing inventory/herd seams rather than a notice alone.

## What works

- `src/farmbench/engine/automation-effects.ts#applyAutomationEffect:445-490` is the single dispatcher for nine kinds. Effects use real seams: `autoFeed:55-118` draws inventory and tops `feedReserveKg`; `autoEggCollection:126-195` mints a `AUTO-EGG-<year>-<day>` lot with a balanced inventory/livestock_sales posting; `autoMilking:204-236` stamps the milking clock; `autoScraping:239-266` cuts `manureKg`; `autoVentilation:269-299` nudges health; `autoIrrigationTuning:314-362` raises `pivotUniformityPct`; `autoGrainDrying:365-442` moves moisture and posts an energy bill.
- There is **one live caller**: `src/farmbench/engine/automation.ts#applyAssetEffect:35`, itself called only from `runNightAutomations:243` (rule path) and `:271` (continuous path). The `wornAssets` set guarantees at most one invocation per asset per Night. P3 A/P4 B2/P5 all observed one effect notice per asset per night while powered and serviced.
- Idempotency by fixed lot id exists in `autoEggCollection:137-140` (`AUTO-EGG-<year>-<day>`), preventing a second collect from minting a duplicate lot.
- Off-notice effects are live: `src/farmbench/engine/automation-assets.ts#installedSecurityCameras:307-314` feeds `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:345` (`:346`), which multiplies realized Night theft loss in `src/farmbench/engine/finance/transfers-night.ts#theftNight:118`.

## What is broken or missing for an AI agent

- **Two same-kind assets crash the Night tick.** `applyAssetEffect` builds effect-notice ids as `NOTICE-AUTO-EFFECT-${yearIndex}-${day}-${kind}-${note.code}` (`automation.ts:43`) with no asset identity. `--seed 1` P6: two `security_camera` purchases both succeeded (`assetCount:2`), then `advance_one_day` threw `TypeError: state contains duplicate notice IDs` (the invariant at `state/invariants.ts` rejects duplicates). This is a legitimate scaling action that permanently breaks Night settlement — the most severe defect in this lens (finding F1).
- **`security_camera` and `generator_auto_transfer` branches are notice-only** (`automation-effects.ts:466-486`). The camera's real effect lives in the separate theft-deterrence seam; the generator's real effect lives in the power seam. An agent reading `AUTOMATION_SECURITY_MONITORED` cannot tell that the effect was actually applied to theft.
- **Some effects are no-ops with empty notes** (`autoFeed` head<=0 at `:58`, `autoEggCollection` no layers/eggs at `:136,:156`, `autoMilking` no dairy at `:214`, `autoScraping` no manure at `:248`, `autoIrrigationTuning` no pivots at `:337`, `autoGrainDrying` no wet lots at `:376`), yet wear is still charged (stage 5 / finding F2).
- **`frost_heater` maps to ventilation, not frost** (`ventilation_controller.ruleKind:'frost_heater'` at `automation-assets.ts:98` → `autoVentilation`), so a capital purchase for a frost rule yields `+0.5` health rather than a frost gate. This overlaps night-passes audit F4; it remains live here.

## Fix

1. Thread `asset.id` into `applyAssetEffect` and include it in the notice id, or route through `src/farmbench/core/ids.ts#uniqueNoticeId` (already used at `automation.ts:136-139`). Add a regression test that two `security_camera` assets survive a night tick (finding F1).
2. Add structured fields (`effectCode`, `assetId`, `applied`) to `AutomationEffectNote`/execution and expose them in the notice, so notice-only branches can be distinguished from real mutations.
3. Gate wear on real effect application rather than invocation (finding F2).

## Evidence citations

`--seed 1` P6 `advance.threw:'TypeError: state contains duplicate notice IDs'`; P3 A/P4 B2/P5 one-effect-per-night results; `src/farmbench/engine/automation-effects.ts:55-490`; `src/farmbench/engine/automation.ts:29-54,243,271`; `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:345`; `src/farmbench/engine/finance/transfers-night.ts#theftNight:118`; `lat.md/scheduler.md#Capital automation`.
