# Findings and fixes - root-crop frost cellar loss

Ranked by severity. Runtime was **not re-probed**; every finding is source-verified.

Counts: Critical 0 / High 0 / Medium 1 / Low 1.

---

## RFC-01 - Frost notice points at a tool that cannot set clamp protection

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/observe-alerts.ts:3290` (`ROOT_FROST_EXPOSURE: 'configure_root_store'`) and `:3468-3469` (`id.includes('clamp') || id.startsWith('root:') -> configure_root_store`). Contrast `src/farmbench/tools/registry/storage.ts:2601-2741` (`configure_root_store` writes only temperature, RH and ventilation).
- **Why:** after a frost loss the notice tells the agent to "re-clamp or sell", and the enabling tool resolves to `configure_root_store`. That tool can record cellar conditions but cannot set `clampCondition` to `protected`. The actual protection paths are `manage_storage action=protect_clamp` (`storage.ts:1856-1857`, `protectClampPaid` at `:159-207`) or `store_root_crop` with `clampCondition`/`frostProtection:true` (`storage.ts:2209,2252-2266`). An agent that follows the notice can spend turns without reducing future frost loss.
- **Exact fix:** change the `ROOT_FROST_EXPOSURE` mapping (and the clamp/root prefix branch) to `protect_clamp`, or to `store_root_crop` when the lot is not yet stored. Keep `configure_root_store` for out-of-band temperature/RH notices only.
- **Regression scenario - positive:** raise a `ROOT_FROST_EXPOSURE` notice for an unprotected root lot; its `enablingTool` must name a tool whose action can set `clampCondition: 'protected'`.
- **Regression scenario - negative:** a temperature/RH out-of-band notice must still map to `configure_root_store`.

---

## RFC-02 - No forward frost-loss projection in the storage readout

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/observability.ts:265-300` (`get_storage_status` root rows); `src/farmbench/engine/observe.ts:445-450`.
- **Why:** the readout exposes current temperature, protected flag and realized loss, but not the loss the next sub-zero night would cause. `rootFrostExposureLossPct` is a pure function of forecast minimum and protection (`crop-quality.ts:471-477`), so the projection is available but not surfaced. The agent only learns of the loss after it is posted.
- **Exact fix:** add `projectedFrostLossPct` (and the forecast `tMinC` it used) to each root lot row, computed as `rootFrostExposureLossPct(forecastMinC, quality.clampCondition === 'protected')`, marked advisory and with `protect_clamp` as the enabling tool when > 0.
- **Regression scenario - positive:** a sub-zero forecast on an unprotected lot must show a non-zero projection that matches the loss applied that night.
- **Regression scenario - negative:** a protected lot or a forecast above 0 C must show 0.
