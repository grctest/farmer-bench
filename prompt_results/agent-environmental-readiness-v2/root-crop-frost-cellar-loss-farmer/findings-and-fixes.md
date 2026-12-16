# Findings and fixes — root-crop frost cellar loss

Verdict **READY-WITH-GAPS**: the notice-only suspicion is resolved (Night really shrinks and regrades lots); the alert routing and exposure coverage remain.

## F1 [Medium] Frost alert names a tool that cannot protect the clamp

- **Where:** `src/farmbench/engine/observe-alerts.ts:4445` (`ROOT_FROST_EXPOSURE: 'configure_root_store'`) vs.
  `src/farmbench/tools/registry/storage.ts:2381` (`protect_clamp`) and `store_root_crop`'s `clampCondition`.
- **Why:** an agent following the enabling tool cannot stop the loss; the prompt notes this.
- **Fix:** route the notice to `protect_clamp`, or teach `configure_root_store` a protection argument.
- **Evidence:** source-verified.

## F2 [Medium] Frost exposure skips lots without a storageQuality record

- **Where:** `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` (`quality === undefined` returns the lot).
- **Why:** a root lot stored without quality metadata is immune, so exposure depends on intake bookkeeping rather than on the physical lot.
- **Fix:** default a storage-quality record at intake and expose every root weight lot.
- **Evidence:** source-verified.

## F3 [Medium] Frost gate is separate from the temperature

- **Where:** `src/farmbench/engine/agronomy.ts:2203-2207` (`active: frost`, `tMinC`).
- **Why:** a freezing night without the `frost` flag charges nothing, and `frost` may be true on a non-freezing night (then the helper returns 0, harmless).
- **Fix:** drive `active` from `tMinC < 0` (the helper already checks it) and keep the flag as an extra.
- **Evidence:** source-verified.

## F4 [Medium] No paired clamp counterfactual

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `roots_protected`/`roots_unprotected` with a forced cold night and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F5 [Low] 5% nightly cap under-prices severe cold

- **Where:** `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct` (`clamp(-tMinC*0.005, 0, 0.05)`).
- **Fix:** raise or remove the cap for a structure-dependent (insulated vs uninsulated) loss.
- **Evidence:** source-verified.

## Verified working

- **source-verified** Night is the sole caller of `applyRootFrostExposure`, and it shrinks quantity/value, regrades and accumulates loss.
- **source-verified** `protect_clamp` is a paid persisted protection that avoids the loss.
- **source-verified** `rootCellarConditionMultiplier` prices warm/cold/dry clamp conditions.
- **source-verified** the regraded lot settles at the lower grade through the shared outlet pricing.
