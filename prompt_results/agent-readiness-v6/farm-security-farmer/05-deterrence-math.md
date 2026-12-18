# Stage 5 — Deterrence math

**Stage verdict: Partially functional.** `theftDeterrenceFactor` is a single live authority that folds in serviced, powered cameras, live control coverage × condition, power availability, patrol recency and perimeter exposure, then clamps to `[0.05, 1]`. The control-condition term has no writer, the site argument is not used by the only settlement caller, and duplicate controls across sites can pin the factor at the floor.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| One authority combines camera, controls, patrol and exposure exactly once | `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` (lines ~481–523) | source-verified | pass |
| Camera share applies only to a serviced, powered camera | `#theftDeterrenceFactor` line ~485 `installedSecurityCameras(state) > 0 ? CAMERA_LOSS_SHARE(0.25) : 1`; `src/farmbench/engine/automation-assets.ts#installedSecurityCameras` filters `conditionPct > 0 && powerAvailable(state)` | source-verified | pass |
| Control coverage × condition, with persistence and power re-check | lines ~488–504; skip when elapsed <0 or > `persistenceDays` or `conditionPct <= 0`; skip powered controls when `!powerAvailable(state)` | source-verified | pass |
| Power outage behavior | `src/farmbench/engine/power-system.ts#powerAvailable` — no seam ⇒ true; grid up ⇒ true; otherwise generator usable and capacity ≥ installed load | source-verified | pass |
| Patrol recency applied once, 7-day window | lines ~505–520 (`patrolFresh`, `×0.9`); site form uses `patrols[siteId]`, no-site form uses farm-wide stamp | source-verified | pass, but settlement uses the no-site form (FS-4) |
| Perimeter exposure capped at 2× | `#theftExposureFactor` (`fence 0.35`, `gate 0.2`, round to 3 decimals, `Math.min(2, factor)`) | source-verified | pass |
| Floor and clamp | line ~522 `Math.max(0.05, Math.min(1, Math.round(factor*1000)/1000))` | source-verified | pass |
| Condition term has a live writer | `conditionPct` written only at install (100); no Night decay or service action | source-verified | **fail — SEC-CONDITION-INERT** |
| Site argument reaches settlement | `theftNight` calls `theftDeterrenceFactor(next)` without `siteId` | source-verified | **fail — FS-4** |
| Marginal control keeps value near the floor | 12 same-kind controls across sites can drive the product below 0.05 and clamp | source-verified | **fail — SEC-STACK-FLOOR** |

## Complete trace

- **Public tool / action and exact schema.** There is no public "compute deterrence" action; the factor is exposed read-only by `get_security_status` (`securityStatusView.theftDeterrenceFactor`) and by the `get_observation` perimeter view. **source-verified.**
- **Registration and availability predicate.** `get_security_status` is registered once at order 96.5, phase `*`, readOnly; no state gate. **source-verified.**
- **Handler.** `securityStatusView(state, siteId?)` calls `theftDeterrenceFactor(state, siteId)`; the site argument is therefore reachable *only* from this read tool (and its exported schema omits the site key — see stage 1). **source-verified.**
- **Engine mutation.** None — the factor is a pure function of persisted state. Its inputs are mutated by `installSecurityControl`, `runSecurityPatrol`, `buyAutomationAsset`/`useAutomationAsset`/`serviceAutomationAsset`, `reportGridOutage`/`advancePowerNight`/`installGenerator` and infrastructure failure/repair. **source-verified.**
- **Scheduler / Night caller.** `src/farmbench/engine/finance/transfers-night.ts#theftNight` calls `#theftDeterrenceFactor(next)` once per qualifying theft event; the call is inside `createFinanceSystem`'s fixed Night order (after `patronageNight`, before `grantReceiptsNight`, `finance-system.ts` line ~173). `activeHazardCount`/`compoundLossFactor` (`events.ts#1397/#1428`) have a live caller in `agronomy.ts#1620` but are **not** consumed by theft settlement. **source-verified.**
- **Persisted state and invariants.** Inputs live on `state.extendedSystems.security`, `.automationAssets`, `.power`, `.infrastructure`; `assertSecurityState`, `assertAdvancedSystemsState` and `assertPowerAvailabilityParity` validate their seams. **source-verified.**
- **Observation / alert.** `securityStatusView` publishes the exact factor and the exposure factor; the perimeter gate card publishes per-kind uplift percentages. **source-verified.**
- **Ledger / NAV settlement.** The factor is applied once to the raw severity loss in `theftNight` (stage 6); no other settlement path multiplies by it. **source-verified.**
- **Exact source symbols.** `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `#CAMERA_LOSS_SHARE`, `#theftExposureFactor`, `#theftUpliftForKind`, `#SECURITY_CONTROLS`; `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`; `src/farmbench/engine/power-system.ts#powerAvailable`; `src/farmbench/engine/finance/transfers-night.ts#theftNight`; `src/farmbench/engine/events.ts#activeHazardCount`, `#compoundLossFactor`.

## Arithmetic note (source-derived, seed-independent)

With one camera and all four controls at condition 100 plus a fresh patrol: `0.25 × 0.8 × 0.72 × 0.88 × 0.78 × 0.9 ≈ 0.089`. The floor 0.05 is not reachable with one of each; it is reachable by repeating a kind across sites (e.g. twelve lighting controls: `0.8^12 × 0.9 ≈ 0.062`, and `× 0.25` with a camera clamps to 0.05). This is **source-derived arithmetic**, not a runtime probe.
