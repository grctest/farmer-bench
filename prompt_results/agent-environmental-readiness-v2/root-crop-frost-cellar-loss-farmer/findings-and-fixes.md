# Findings and fixes - root-crop frost cellar loss

Ranked by severity. Runtime was **not re-probed**; every finding is source-verified.

Counts: Critical 0 / High 0 / Medium 3 / Low 2 (after the enhancement pass;
originally Medium 1 / Low 1).

---

## RFC-01 - Frost notice points at a tool that cannot set clamp protection

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/observe-alerts.ts:3290` (`ROOT_FROST_EXPOSURE: 'configure_root_store'`) and `:3468-3469` (`id.includes('clamp') || id.startsWith('root:') -> configure_root_store`). Contrast `src/farmbench/tools/registry/storage.ts:2601-2741` (`configure_root_store` writes only temperature, RH and ventilation).
- **Why:** after a frost loss the notice tells the agent to "re-clamp or sell", and the enabling tool resolves to `configure_root_store`. That tool can record cellar conditions but cannot set `clampCondition` to `protected`. The actual protection paths are `manage_storage action=protect_clamp` (`storage.ts:1856-1857`, `protectClampPaid` at `:159-207`) or `store_root_crop` with `clampCondition`/`frostProtection:true` (`storage.ts:2209,2252-2266`). An agent that follows the notice can spend turns without reducing future frost loss.
- **Exact fix:** change the `ROOT_FROST_EXPOSURE` mapping (and the clamp/root prefix branch) to `protect_clamp`, or to `store_root_crop` when the lot is not yet stored. Keep `configure_root_store` for out-of-band temperature/RH notices only.
- **Regression scenario - positive:** raise a `ROOT_FROST_EXPOSURE` notice for an unprotected root lot; its `enablingTool` must name a tool whose action can set `clampCondition: 'protected'`.
- **Regression scenario - negative:** a temperature/RH out-of-band notice must still map to `configure_root_store`.
- **Re-verified:** `observe-alerts.ts:3290` (`ROOT_FROST_EXPOSURE: 'configure_root_store'`) and `:3468-3469` unchanged; `configure_root_store` still writes only `holdingTempC`/`holdingRhPct`/`ventilationOn` (`storage.ts:2703-2719`); `protect_clamp` still dispatches to `protectClampPaid` (`storage.ts:1856-1857`) which sets `clampCondition: 'protected'` (`crop-quality.ts:2504-2524`); `store_root_crop` still accepts `clampCondition`/`frostProtection` (`storage.ts:2252-2269`). One more instance of the same misdirection: an already-protected lot returns `PRECONDITION_FAILED` with `enablingTool: 'configure_root_store'` (`storage.ts:173-178`) (source-verified).

---

## RFC-02 - No forward frost-loss projection in the storage readout

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/observability.ts:265-300` (`get_storage_status` root rows); `src/farmbench/engine/observe.ts:445-450`.
- **Why:** the readout exposes current temperature, protected flag and realized loss, but not the loss the next sub-zero night would cause. `rootFrostExposureLossPct` is a pure function of forecast minimum and protection (`crop-quality.ts:471-477`), so the projection is available but not surfaced. The agent only learns of the loss after it is posted.
- **Exact fix:** add `projectedFrostLossPct` (and the forecast `tMinC` it used) to each root lot row, computed as `rootFrostExposureLossPct(forecastMinC, quality.clampCondition === 'protected')`, marked advisory and with `protect_clamp` as the enabling tool when > 0.
- **Regression scenario - positive:** a sub-zero forecast on an unprotected lot must show a non-zero projection that matches the loss applied that night.
- **Regression scenario - negative:** a protected lot or a forecast above 0 C must show 0.
- **Re-verified:** `rootFrostExposureLossPct` is still a pure function of `(tMinC, protectedClamp)` (`crop-quality.ts:471-477`) and no readout exposes a projection: `observability.ts:262-300` root rows carry temperature/RH/ventilation/loss but not the protected flag or a projected loss, and `observe.ts:418-454` publishes `frostProtected` and realized loss but no projection (source-verified).
- **Improved fix:** add `projectedFrostLossPct` and the forecast `tMinC` to both `get_storage_status` root rows (`observability.ts:270-298`) and the observation rootLotQuality (`observe.ts:434-453`), computed with `rootFrostExposureLossPct(forecastMinC, quality.clampCondition === 'protected')`, marked advisory, with `protect_clamp`/`store_root_crop` as the enabling tools when non-zero. Do not surface the raw hidden draw - only the projection from the public forecast.

---

## New findings (enhancement pass)

### NEW-01 - Frost write-down shrinks lots without any ledger posting

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/crop-quality.ts:515-531` (`applyRootFrostExposure` returns lots only); `src/farmbench/engine/agronomy.ts:2145-2152` (caller assigns inventory, pushes notices, posts nothing); contrast `src/farmbench/engine/market-system.ts:630-643` with `:121-149` (`postMarketRealizedLoss` posts balanced `losses`/`inventory`).
- **Why:** the frost pass reduces `quantity` and `valueCents` and raises `storageLossPct`, so NAV falls through the inventory sum, but the journal's inventory account and P&L keep the pre-frost value. Grain storage shrink posts a balanced entry on the same Night; frost does not. This is the same accounting divergence the produce-holding report raises as ENV74-M2, on the same agronomy Night block.
- **Fix:** have `applyRootFrostExposure` return the summed value write-down per lot and post one balanced `losses` debit / `inventory` credit entry from the agronomy Night caller with a once-key memo (e.g. `root-frost:<year>:<day>`). Coordinate with ENV74-M2 so one posting helper covers produce/root holding decay and frost; do not add two independent postings for the same Night.
- **Positive regression:** after a sub-zero Night, the ledger `inventory` balance falls by exactly the summed lot value delta and the entry is balanced; NAV delta equals the same cents.
- **Negative regression:** a protected lot or a warm night posts nothing; replaying the same Night does not post twice; the grain shrink entry is unchanged.

### NEW-02 - `store_root_crop` silently defaults the clamp to `protected` at no cost

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/storage.ts:2252-2258`.
- **Why:** when neither `clampCondition` nor `frostProtection` is supplied, the handler stores the lot with `clampCondition: 'protected'`, so the frost lens is off by default while the explicit `protect_clamp` action charges `PROTECT_CLAMP_COST_CENTS` (1,200) for protection plus storability. An agent gets the frost-immune state for free by omitting an argument, and the persisted state does not show that a choice was made.
- **Fix:** either require an explicit clamp choice at store time, or document the default in the tool description and stage docs and keep `protect_clamp` as the storability upgrade. Do not change the loss formula. Caution: flipping the default to an unprotected condition would make every lot stored without clamp arguments start taking frost loss, so documenting the current default is the lower-regression option unless the scenarios are updated deliberately.
- **Positive regression:** storing without a clamp argument yields a documented condition (e.g. `warm`) or a validation error naming the allowed values; protection is only obtained by an explicit argument or the paid action.
- **Negative regression:** an explicit `frostProtection: true` still stores `protected`; legacy lots with `protected` keep losing nothing.

### NEW-03 - Frost exposure requires the seeded frost event, not just a sub-zero night

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/agronomy.ts:1232-1236` (`frost = isEventActive(state.events, 'frost', ticks)`) and `:2146-2152` (`active: frost`); `src/farmbench/engine/crop-quality.ts:491-493` (early return when `!input.active`).
- **Why:** the prompt's lens is "sub-zero nights after harvest shrink ... root lots". The loss function itself is temperature-driven, but the caller only runs it when the seeded `frost` event is active. A night with `tMinC < 0` and no frost event leaves an unprotected lot untouched, while a frost event on a mild night does nothing (temperature guard). The event is a seeded hazard, not a temperature read, so the mechanic is partially wired to the wrong trigger.
- **Fix:** drive the pass from the actual night minimum (e.g. `active: frost || tMinC < 0`, or pass a cellar-adjusted threshold), and keep the `tMinC >= 0` guard. If a frost event is intended to model a cold snap that penetrates storage, say so in the stage docs and add a temperature floor to the event gate.
- **Positive regression:** a sub-zero Night without a frost event still applies the bounded loss; a frost event on a night above 0 C applies none.
- **Negative regression:** protected lots and non-root lots are unchanged; loss stays capped at 5% per night and cumulative `storageLossPct` at 0.95.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| RFC-01 | Confirmed | Medium kept; one more misdirecting `enablingTool` at `storage.ts:177` |
| RFC-02 | Confirmed | Low kept; protected flag lives in `observe.ts`, not `get_storage_status` |
| Stage 5 verdict | Corrected | "Fully functional" -> "Not verifiable": the fixed-seed counterfactual was explicitly not run |
| NEW-01 | New | unposted frost write-down (Medium), shares root cause with ENV74-M2 |
| NEW-02 | New | silent `protected` default at store time (Low) |
| NEW-03 | New | exposure gated on the seeded frost event rather than sub-zero temperature (Medium) |

Totals: confirmed 2, corrected 1, invalidated 0, new 3. Runtime not re-probed
(seed 42, current ruleset, "standard diversified farm", 365 days); all
dispositions are source-verified.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| RFC-01 | Medium | OPEN | `observe-alerts.ts:3290`, `:3468-3469` still map root/clamp notices to `configure_root_store`, which writes only temp/RH/ventilation (`storage.ts:2701-2703`); `protect_clamp` is at `storage.ts:1856-1857`. |
| RFC-02 | Low | OPEN | `observability.ts:262-300` and `observe.ts:418-453` still expose no projected frost loss or forecast `tMinC`. |
| NEW-01 | Medium | DUPLICATE | prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/findings-and-fixes.md#ENV74-M2 — same unposted Night write-down; the canonical posting helper must also cover the frost writer (`agronomy.ts:2164-2170`). |
| NEW-02 | Low | OPEN | `storage.ts:2241-2247` still defaults `clampCondition` to `protected` when omitted, and the tool description (`:2197-2198`) does not document the default. |
| NEW-03 | Medium | OPEN | Exposure is still gated on the seeded frost event (`agronomy.ts:1247-1249`, `:2164-2167`), not sub-zero `tMinC`; `crop-quality.ts:491-493` returns when inactive. |
<!-- closure-pass:end -->
