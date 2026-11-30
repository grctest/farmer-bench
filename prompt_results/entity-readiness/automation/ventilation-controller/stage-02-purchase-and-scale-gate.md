# Stage 2 — Purchase and scale gate (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Public tool `buy_automation` | `operations.ts` (853–896) | source-verified |
| Scale / cap / funds gates and ordered checks | `automation-assets.ts#buyAutomationAsset` (142–220) | source-verified |
| Scale from real herd state, 40-head floor | `#scaleForAsset` / `#scaleFor` (73–133) | source-verified |
| Id `AUTO-ASSET-<n>` | `#buyAutomationAsset` line 172 | source-verified |
| equipment/cash posted once | `#buyAutomationAsset` lines 179–195 | source-verified |
| Failed purchase posts nothing | early returns at 149, 161, 162–164, 165–167, 168–170 | source-verified |

## Complete trace

- **Exposed/reachable:** `buy_automation` (operations domain, phase M/A/E) reads `assetKind`/`kind` and optional `linkedId`; `isAutomationAssetKind` rejects unknown kinds with `UNKNOWN_PRODUCT`.
- **Executed:** `buyAutomationAsset` checks, in order: unknown product → `UNKNOWN_PRODUCT`; duplicate kind/link → `ALREADY_INSTALLED` (tool maps to `PRECONDITION_FAILED` with `enablingTool:'get_automation_status'`); `scaleForAsset < 40` → `SCALE_NOT_MET`; `assets.length >= 20` → `RECORD_CAP_EXCEEDED`; `cashCents < capitalCents` → `INSUFFICIENT_FUNDS`. No ledger write occurs before all gates pass.
- **Effective/settled:** on success mints `AUTO-ASSET-${assets.length+1}`, posts a single balanced `equipment` debit / `cash` credit for 1,800,000¢, rebuilds `finance.cashCents` from `accountBalanceCents(ledger,'cash')`, and appends the asset at `conditionPct:100`. `installGenerator` is only called for `generator_auto_transfer` (lines 212–218), not for ventilation.
- **Recoverable:** each rejection is a distinct code with unchanged state; a failed purchase mints no asset and posts no cash.
- **Observed:** status tool discloses the purchased asset and its profile.
- **Evidence:** source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 2 — Purchase and scale gate (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
