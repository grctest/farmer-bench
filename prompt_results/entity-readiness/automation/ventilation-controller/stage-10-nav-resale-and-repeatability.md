# Stage 10 — NAV, resale and repeatability (`ventilation_controller`)

**Gate: pass with Low gap A-F3.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital marked to condition in NAV, once | `scoring.ts#automationCapitalCents` (220–229), NAV bucket (588, 620, 672) | source-verified |
| No double count with structure/power | `scoring.ts#computeNav` buckets (672–717) | source-verified |
| No cash-resale tool exists | directory-wide grep: no `sell_automation` in `src/` | source-verified |
| Second-season persistence | asset state has `installedYearIndex`/`lastMaintenanceYearIndex` (31–40) | source-verified |

## Complete trace

- **Settled:** `automationCapitalCents` sums `capitalCents * conditionPct / 100` per asset; the `automation` bucket is added once in NAV (line 672) and included in totals (694, 717). A power-availability write-down (456) adjusts quality, not a second capital posting.
- **Durable:** installed asset, `conditionPct`, `lastMaintenanceYearIndex`, rule `createdYearIndex/day` and the ledger all persist across a tick and year boundary; `assertLeverageState` enforces invariants.
- **Gap A-F3 [Low]:** capital is recoverable in NAV only. No `sell_automation` action is registered anywhere in `src/farmbench/tools`, so an agent cannot convert residual hardware value to cash. See `findings-and-fixes.md`.
- **Repeatability:** the annual maintenance stamp makes the second-season charge idempotent; service and rule binding persist. Not re-run at runtime.
- **Evidence:** source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 10 — NAV, resale and repeatability (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
