# Stage 10 — NAV, resale and repeatability

**Verdict: Partially functional.** Capital is valued once in a dedicated automation NAV bucket and resale is implemented, but a change in installed load from buying, servicing or wearing an asset does not re-derive the opt-in power-availability bucket, so the invariant can reject the call (RM-12).

## NAV

`src/farmbench/engine/scoring.ts#automationCapitalCents` sums, per installed asset, `round(capitalCents × clamp(conditionPct, 0, 100) / 100)`. That value becomes the `automation` raw bucket (`collectRawSums`) and is assembled into `NavBreakdown.automation` / `automationAssets`. It is separate from:

- `machinery` (resale value of `state.machinery.machines`),
- `structures` (structures plus infrastructure and manure facility sub-buckets),
- `cash` (`state.finance.cashCents`).

`equipment` is a ledger account used for capital bookkeeping and is **not** a NAV bucket, so the 18,000,000¢ purchase cannot be double-counted with the automation bucket. Purchase: cash −18,000,000, automation +18,000,000 → NAV neutral at condition 100. Maintenance and labour upkeep: cash expense → NAV −cost. Service: cash −repair, automation +repair → NAV neutral. Sale: cash +proceeds, automation −proceeds → NAV neutral at the same condition.

Forced liquidation applies the `automation: 0.6` haircut (`FORCED_LIQUIDATION_HAIRCUTS`); holding basis uses 1. The terminal-settlement insolvency view groups `automationAssets` with machinery and sensors under `equipment` recoveries.

## Resale

`sellAutomationAsset` (`automation-assets.ts`) prices proceeds as `round(capitalCents × condition / 100)` with no caller price, posts debit `cash` / credit `equipment`, removes the asset (and the collection when it was the last), clears generator capacity when selling an automatic-transfer generator, and calls `applyPowerAvailabilityBucket`. A condition-0 asset returns `PRECONDITION_FAILED` (proceeds 0); servicing first is the recovery path.

## RM-12: stale power-availability bucket

`power-system.ts#applyPowerAvailabilityBucket` persists `power.availabilityFactor = derivePowerAvailabilityFactor(state)` only when the run config opts in (`runConfig.enablePowerAvailabilityBucket === true`). It is called by `reportGridOutage`, `installGenerator`, `sellAutomationAsset` and at Night, but **not** by `buyAutomationAsset` (non-generator path), `serviceAutomationAsset` or `useAutomationAsset`.

`state/invariants-extra.ts#assertPowerAvailabilityParity` (always in `assertStateInvariants`, but early-returns unless the bucket is enabled) requires the persisted factor to equal the derived factor. Buying a milker raises `installedAutomationLoadKw` by 6; during an outage where the generator capacity now falls below the new load, the derived coverage changes while the persisted factor does not. The dispatcher runs `assertStateInvariants` after every mutating tool, so the purchase/service is rejected with `VALIDATION_ERROR` / `INVARIANT_VIOLATION` (“power availabilityFactor disagrees with power state”). The agent cannot re-derive it easily in the same phase: `report_grid_outage` refuses `ALREADY_OUT`, and its `extend` argument is rejected at the boundary (RM-13); the Night pass eventually re-derives it. This is opt-in, but it blocks a legitimate action.

## Second season

Nothing in the year roll clears `extendedSystems.automationAssets`, `automation.rules`, `lastMaintenanceYearIndex` or `power`. `clock.ts#advancePhase` only changes `yearIndex`, `day` and `phase`, so condition, service due, rule binding and the maintenance stamp persist into year 1. `lastAutomationNight` is overwritten on the next executing Night and is not cleared on sale, so it can be stale until then (folded into RM-11).

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| Automation capital is a distinct condition-scaled NAV bucket | source-verified | `scoring.ts#automationCapitalCents`, `#collectRawSums`, `#assembleNav` |
| Equipment ledger is not a NAV bucket | source-verified | `scoring.ts` bucket list (no `equipment` asset) |
| Purchase/service/sale are NAV-neutral at equal condition | source-verified (arithmetic) | `automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`, `#sellAutomationAsset`; `scoring.ts` |
| Forced-liquidation automation haircut is 0.6 | source-verified | `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` |
| Sale is implemented with condition-scaled proceeds | source-verified | `automation-assets.ts#sellAutomationAsset`; `operations.ts#sell_automation` |
| Power bucket is not re-derived on buy/service/wear | source-verified | `automation-assets.ts` (only sale calls `applyPowerAvailabilityBucket`; generator install calls it); `power-system.ts#applyPowerAvailabilityBucket` |
| Parity invariant rejects a mismatch | source-verified | `invariants-extra.ts#assertPowerAvailabilityParity`; `invariants.ts#assertStateInvariants` |
| Automation state survives the year boundary | source-verified | `clock.ts#advancePhase` (no state reset) |

## Findings

- **RM-12 (Medium)** — stale power-availability bucket after buy/service/wear (opt-in).
