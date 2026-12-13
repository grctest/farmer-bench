# Root-crop frost cellar-loss farmer - findings and fixes

Ranked Critical / High / Medium / Low. Every finding is **source-verified** against current `src/farmbench`; runtime was not re-probed (fixed setup for any future probe: `--seed 1`, current ruleset, "standard diversified farm", 365 days).

Severity meaning: **Critical** = the loop cannot run or is unwinnable; **High** = the core lens mechanic is materially wrong or unreachable; **Medium** = partial, misleading or uncalibrated seam; **Low** = cosmetic, advisory or robustness.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 1 | RC-1 |
| Medium | 4 | RC-2, RC-3, RC-4, RC-5 |
| Low | 3 | RC-6, RC-7, RC-8 |

Prior-audit item re-checked and **resolved** in current source (not re-reported): the Night frost step is no longer notice-only - it shrinks quantity and value and regrades persisted root lots (`src/farmbench/engine/crop-quality.ts:503-531`). The prompt's remaining caveat is re-confirmed: the frost alert names `configure_root_store`, which cannot set clamp protection (RC-2), and no paired root-storage lens exists (`src/farmbench/runner/lifecycle-drivers-environmental.ts:854`, `1838-1857` are standing-crop proxies).

## High

### RC-1 - Frost exposure is gated on a random `frost` event, not on sub-zero temperature

- Evidence class: source-verified.
- Location: `src/farmbench/engine/agronomy.ts:1250-1254` (frost flag), `2156-2164` (exposure call); `src/farmbench/engine/crop-quality.ts:491-501`; `src/farmbench/catalog/data/events/events.json:14-21`; `src/farmbench/engine/events.ts:781-815` (roll), `460-471` (`isEventActive`).
- Why: the only caller sets `active: frost`, and `frost` is the active `frost` catalog event. That event is rolled from an annual probability of 0.18 with a 4-tick (one-day) duration and no temperature condition, so sub-zero nights outside the event never reach stored roots (roughly four years in five have no event), and an event on a warm day prices nothing (`tMinC >= 0` short-circuits). The mechanic exists but is nearly unreachable by weather. `arm_disaster_campaign` with `eventId` can stage the event on a chosen day (`src/farmbench/tools/registry/events.ts:256-305`; `src/farmbench/engine/events.ts:364-390`) at no retainer, which makes it scriptable but not physical.
- Exact fix: derive exposure from the settled Night minimum (and the store's microclimate/cellar temperature) every Night, and keep the `frost` event only as an amplifier (e.g. severity multiplier). Optionally also trigger the event when `tMinC < 0`.
- Positive regression: a -8 C night in a year with no frost event shrinks an unprotected lot and emits the notice.
- Negative regression: a frost event on a +10 C night applies no loss, and a protected lot is untouched.

## Medium

### RC-2 - `ROOT_FROST_EXPOSURE` points the agent at a tool that cannot protect the lot

- Evidence class: source-verified.
- Location: `src/farmbench/engine/observe-alerts.ts:3838` (`NOTICE_TOOL_BY_CODE`), `3954-3972` (`noticeEnablingTool`), `4016-4018` (id fallback for `root:`/`clamp`); `src/farmbench/engine/observe-views.ts:4528` (mapping surfaced); `src/farmbench/tools/registry/storage.ts:3201-3338` (`configure_root_store` writes only `holdingTempC`/`holdingRhPct`/`ventilationOn`), `2841-2848` (`store_root_crop` clamp args), `2386` (`protect_clamp`).
- Why: the notice maps to `configure_root_store`, which only records temperature, RH and ventilation. It cannot set `clampCondition` or frost protection, so following the alert does not stop the loss. `store_root_crop` (`clampCondition`/`frostProtection`) and `manage_storage` `protect_clamp` are the tools that can.
- Exact fix: map `ROOT_FROST_EXPOSURE` to `manage_storage` (or add `clampCondition`/`frostProtection` arguments to `configure_root_store`), and include the lot id in the notice data.
- Positive regression: an agent that follows the alert can actually set protection and the next frost night skips the lot.
- Negative regression: other notice-to-tool mappings are unchanged (`tests/unit/engine/p2-environmental-observability.test.ts:233-247` still passes for the other codes).

### RC-3 - `clampHoldDays` is dead persisted state; the overrun alert hardcodes 30

- Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/storage.ts:2918-2938` (validate/write), `3043`, `3072` (persist/echo); `src/farmbench/engine/state/storage-state.ts:231` (field); `src/farmbench/engine/observe.ts:449-471` (display and `clampDays > 30` alert).
- Why: the tool validates and writes a 10-30 day hold, and observation displays it, but no decay, settlement or alert consumes it. `CLAMP_HOLD_EXCEEDED` fires on `clampDays > 30` regardless of the configured hold, so a 10-day hold has no consequence beyond the generic decay.
- Exact fix: read `clampHoldDays` in the clamp-overrun alert and in a holding-window loss step (e.g. accelerate loss after the configured hold), or remove the argument and field.
- Positive regression: a lot configured to a 10-day hold gets the overrun alert on day 11.
- Negative regression: a lot with the default hold behaves exactly as today.

### RC-4 - Protection is a label, not a physical state

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:498` (protected skip), `266-273` (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `frozen: 3`), `1443-1446` (multiplier read), `2504-2529` (`protectClampLot`); `src/farmbench/tools/registry/storage.ts:2841-2848` (free default), `273-361` (paid protection), `3257-3260` (configure accepts -30 C).
- Why: a lot marked `protected` skips frost loss regardless of its recorded cellar temperature (which can be -30 C), and nothing transitions a clamp to `frozen` on a sub-zero night - the caller must assert it. The physical frost state and the persisted label are decoupled: the frost skip is driven by a label, the decay multiplier is driven by a label, and neither is driven by the weather. Protection also costs nothing by default at store time, so the paid `protect_clamp` only matters for lots stored without it.
- Exact fix: derive clamp condition from the recorded/derived cellar temperature (auto `frozen` below 0 C, auto-clear `protected` when sub-zero) or refuse a `protected` assertion below 0 C, and require a heated-store cost for protection.
- Positive regression: a protected lot recorded at -5 C still takes frost/cellar loss until it is actually heated.
- Negative regression: a protected lot at 4 C is unchanged.

### RC-5 - Cellar temperature and humidity are free caller claims with no cost or weather coupling

- Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/storage.ts:3201-3338` (`configure_root_store`, validation `3257-3260`), `2822-2835` (`store_root_crop` accepts -5..40 C); `src/farmbench/engine/crop-quality.ts:1146-1181` (`rootCellarConditionMultiplier`), `1435-1441` (Night read).
- Why: the agent can record any reading from -30 to 50 C and 0-100% RH at no cost, with no equipment, energy or outdoor-weather constraint, and the Night decay multiplier trusts it. Recording the ideal 7 C / 92% band removes the warm/dry penalties for free, and the frost step ignores the readings entirely. There is no utility charge for heating a root cellar.
- Exact fix: derive the cellar temperature from outside weather plus insulation and a paid heating/ventilation action (energy posted to utilities), clamp the claim to what installed infrastructure can achieve, and keep absent readings neutral.
- Positive regression: an unheated cellar tracks outdoor cold and a lot can freeze; paying for heat keeps it in band.
- Negative regression: a lot with no recorded readings still uses the neutral defaults (multiplier 1).

## Low

### RC-6 - No frost-exposure threshold or forecast in the readout, and root lots without a storage record are immune

- Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/observability.ts:305-360` (`get_storage_status` root lot rows), `src/farmbench/engine/observe.ts:421-471` (`rootLotQuality`), `src/farmbench/engine/crop-quality.ts:497-500` (early return).
- Why: neither storage nor field status publishes the per-night loss curve or tonight's projected frost loss, so the agent learns the cost only after the loss is written (the curve is documented in `lat.md/crop-operations.md:55` but not exposed). Separately, `applyRootFrostExposure` returns the lot untouched when `storageQuality` is undefined, so a root weight lot that reaches inventory without a quality record takes no frost loss at all.
- Exact fix: add `projectedFrostLossPct` (from the forecast minimum and the lot's protection) to `get_storage_status` root rows, and treat a root lot without a quality record as unprotected (create a default record) rather than immune.
- Positive regression: the agent can sell or protect the lot the day before a forecast cold night; an unrecorded root lot still loses under frost.
- Negative regression: warm nights and protected lots show zero projected loss.

### RC-7 - No once-key on the frost lot write

- Evidence class: source-verified (absence), consequence conditional.
- Location: `src/farmbench/engine/crop-quality.ts:503-531` (quantity/value/grade/loss write), `506` (notice id per year/day/lot); `src/farmbench/engine/state/invariants.ts:1297-1300` (unique notice ids).
- Why: the notice id is deterministic per year/day/lot, but the lot write carries no idempotency stamp. Re-applying the same Night tick to the same state would shrink the lot twice and append a duplicate notice id, which the notice-uniqueness invariant would then reject. No current replay path re-applies a completed tick, so this is a robustness gap rather than a live bug.
- Exact fix: stamp `lastFrostExposureOrdinal` on `storageQuality` and skip when it equals the current clock ordinal.
- Positive regression: applying the same Night tick twice leaves the lot unchanged after the first application.
- Negative regression: the next Night still applies a fresh loss.

### RC-8 - One capped frost night cannot cross the regrade threshold

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:476` (5% cap), `525` (regrade on cumulative loss); `src/farmbench/engine/application-constraints.ts:1941-1950` (10%/20% steps).
- Why: the per-night loss is capped at 5%, while the first grade step needs 10% cumulative storage loss. Because the `frost` event lasts one day, a single event alone leaves the grade unchanged unless prior decay already pushed the lot near the threshold. The quantity/value shrink is still real, so the lot loses value without a grade change - the "regrade" half of the lens is rarely observable from frost alone.
- Exact fix: either regrade on the frost-specific loss share (e.g. step at 5%) or carry a `frostLossPct` separate from general storage loss and let two capped nights (or 5% + existing decay) reach the first step; alternatively extend the event to multiple nights.
- Positive regression: two consecutive -10 C frost nights move a US No. 1 lot to US No. 2.
- Negative regression: a warm night or a protected lot leaves the grade unchanged.
